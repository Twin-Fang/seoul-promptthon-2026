package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.analysis.AnalysisCommand;
import kr.twinfang.seoulit.analysis.AnalysisService;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.video.VideoStore;
import kr.twinfang.seoulit.video.YouTubeClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * 영상 수집 후 엔진 실행: SAMPLE(예시 캡션을 실제 엔진으로 처리), YOUTUBE(최근 7일 서울 쇼츠, 키 필요)
 * 동시 3건 처리, 이미 처리한 영상은 건너뜀, 수집은 한 번에 하나만 실행
 */
@Slf4j
@Service
public class VideoCollectionService {

    // 수집 영상의 카드 언어 (대시보드 집계에는 영향 없음)
    private static final String COLLECTION_UI_LANGUAGE = "en";
    // YouTube 수집 언어 3개 (언어별 건수 한도는 설정값: seoulit.collection.youtube-video-count-per-language)
    private static final List<String> YOUTUBE_COLLECTION_LANGUAGES = List.of("en", "ja", "zh");
    private static final Duration YOUTUBE_COLLECTION_PERIOD = Duration.ofDays(7);
    private static final String YOUTUBE_SHORTS_URL_PREFIX = "https://www.youtube.com/shorts/";
    private static final String MESSAGE_SOURCE_REQUIRED = "source must be SAMPLE or YOUTUBE.";
    private static final String MESSAGE_YOUTUBE_KEY_REQUIRED =
            "YOUTUBE_API_KEY is required for YouTube collection. Use the sample collection instead.";
    private static final String MESSAGE_COLLECTION_RUNNING = "A collection is already running. Try again shortly.";

    private final AnalysisService analysisService;
    private final SampleVideoCatalog sampleVideoCatalog;
    private final VideoStore videoStore;
    private final YouTubeClient youTubeClient;
    private final CallLogRecorder callLogRecorder;
    private final int youtubeVideoCountPerLanguage;
    private final ExecutorService videoCollectionExecutor;
    private final AtomicBoolean isCollectionRunning = new AtomicBoolean(false);

    public VideoCollectionService(
            AnalysisService analysisService,
            SampleVideoCatalog sampleVideoCatalog,
            VideoStore videoStore,
            YouTubeClient youTubeClient,
            CallLogRecorder callLogRecorder,
            SeoulitExpansionProperties expansionProperties,
            @Qualifier(ExecutorConfig.VIDEO_COLLECTION_EXECUTOR) ExecutorService videoCollectionExecutor) {
        this.analysisService = analysisService;
        this.sampleVideoCatalog = sampleVideoCatalog;
        this.videoStore = videoStore;
        this.youTubeClient = youTubeClient;
        this.callLogRecorder = callLogRecorder;
        this.youtubeVideoCountPerLanguage = expansionProperties.collection().youtubeVideoCountPerLanguage();
        this.videoCollectionExecutor = videoCollectionExecutor;
    }

    /**
     * 수집 1회: 출처 확인 > 대상 준비(이미 처리한 영상 제외) > 동시 3건씩 엔진 실행 > 결과 집계
     */
    public CollectionResponse collect(String requestedSource) {
        CollectionSource collectionSource = parseSource(requestedSource);
        if (!isCollectionRunning.compareAndSet(false, true)) {
            throw new SeoulitException(ErrorCode.RATE_LIMITED, MESSAGE_COLLECTION_RUNNING);
        }
        try {
            Stopwatch stopwatch = Stopwatch.start();
            CollectionPlan collectionPlan = collectionSource == CollectionSource.SAMPLE
                    ? planSampleCollection()
                    : planYouTubeCollection();
            int analyzedVideoCount = runAnalyses(collectionPlan.analysisCommands());
            int failedVideoCount = collectionPlan.analysisCommands().size() - analyzedVideoCount;
            log.info("[collection] finished : source={} requested={} analyzed={} failed={} skipped={} {}ms",
                    collectionSource, collectionPlan.requestedVideoCount(), analyzedVideoCount, failedVideoCount,
                    collectionPlan.countSkippedVideos(), stopwatch.measureElapsedMilliseconds());
            return new CollectionResponse(
                    collectionPlan.requestedVideoCount(),
                    analyzedVideoCount,
                    failedVideoCount,
                    collectionPlan.countSkippedVideos(),
                    stopwatch.measureElapsedMilliseconds());
        } finally {
            isCollectionRunning.set(false);
        }
    }

    private CollectionSource parseSource(String requestedSource) {
        try {
            return CollectionSource.valueOf(requestedSource == null ? "" : requestedSource.strip().toUpperCase());
        } catch (IllegalArgumentException exception) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_SOURCE_REQUIRED);
        }
    }

    private CollectionPlan planSampleCollection() {
        List<SampleVideo> sampleVideos = sampleVideoCatalog.findAll();
        List<AnalysisCommand> analysisCommands = sampleVideos.stream()
                .filter(sampleVideo -> !videoStore.hasAnalyzedVideo(sampleVideo.sampleId()))
                .map(sampleVideo -> AnalysisCommand.createForSampleVideo(
                        sampleVideoCatalog.toCollectedVideo(sampleVideo), COLLECTION_UI_LANGUAGE))
                .toList();
        return new CollectionPlan(sampleVideos.size(), analysisCommands);
    }

    // 언어 3개로 검색 > 중복 ID 제거 > 이미 처리한 영상 제외
    private CollectionPlan planYouTubeCollection() {
        if (!youTubeClient.isConfigured()) {
            throw new SeoulitException(ErrorCode.EXTERNAL_KEY_REQUIRED, MESSAGE_YOUTUBE_KEY_REQUIRED);
        }
        CallTrace callTrace = new CallTrace();
        Instant publishedAfter = Instant.now().minus(YOUTUBE_COLLECTION_PERIOD);
        Set<String> videoIds = new LinkedHashSet<>();
        // 검색 결과가 한도보다 많이 와도 언어별 한도까지만 사용
        YOUTUBE_COLLECTION_LANGUAGES.forEach(language -> youTubeClient
                .searchRecentShortVideoIds(language, publishedAfter, youtubeVideoCountPerLanguage, callTrace).stream()
                .limit(youtubeVideoCountPerLanguage)
                .forEach(videoIds::add));
        callLogRecorder.saveTrace(callTrace, null);
        List<AnalysisCommand> analysisCommands = videoIds.stream()
                .filter(videoId -> !videoStore.hasAnalyzedVideo(videoId))
                .map(videoId -> AnalysisCommand.createForCollectedUrl(YOUTUBE_SHORTS_URL_PREFIX + videoId,
                        COLLECTION_UI_LANGUAGE))
                .toList();
        return new CollectionPlan(videoIds.size(), analysisCommands);
    }

    // 성공한 분석 수 반환 (1건 실패해도 나머지는 계속)
    private int runAnalyses(List<AnalysisCommand> analysisCommands) {
        List<CompletableFuture<Boolean>> analysisFutures = analysisCommands.stream()
                .map(analysisCommand -> CompletableFuture.supplyAsync(
                        () -> tryAnalyze(analysisCommand), videoCollectionExecutor))
                .toList();
        return (int) analysisFutures.stream().map(CompletableFuture::join).filter(Boolean::booleanValue).count();
    }

    private boolean tryAnalyze(AnalysisCommand analysisCommand) {
        try {
            analysisService.analyze(analysisCommand);
            return true;
        } catch (RuntimeException exception) {
            log.warn("[collection] failed : one video skipped ({})", LogTextSanitizer.sanitize(exception.getMessage()));
            return false;
        }
    }

    /**
     * 수집 출처: SAMPLE 예시 캡션, YOUTUBE 실제 검색
     */
    private enum CollectionSource {
        SAMPLE,
        YOUTUBE
    }

    private record CollectionPlan(int requestedVideoCount, List<AnalysisCommand> analysisCommands) {

        int countSkippedVideos() {
            return requestedVideoCount - analysisCommands.size();
        }
    }
}
