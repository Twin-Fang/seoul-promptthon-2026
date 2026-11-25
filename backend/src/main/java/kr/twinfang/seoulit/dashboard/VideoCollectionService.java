package kr.twinfang.seoulit.dashboard;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.analysis.AnalysisCommand;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.AnalysisService;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.FoundVideo;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchCall;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchHit;
import kr.twinfang.seoulit.video.VideoStore;
import kr.twinfang.seoulit.video.YouTubeClient;
import kr.twinfang.seoulit.video.YouTubeSearchResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * 영상 수집 후 엔진 실행: SAMPLE(예시 캡션을 실제 엔진으로 처리), YOUTUBE(최근 7일 쇼츠를 여행 의도 검색어로 검색, 키 필요)
 * YouTube: 검색 호출 수 한도 > 중복 제거 > 언어별·전체 한도. 할당량 소진이면 그때까지 찾은 영상만 처리
 * 동시 3건 처리, 이미 처리한 영상은 건너뜀, 수집은 한 번에 하나만 실행
 */
@Slf4j
@Service
public class VideoCollectionService {

    // 수집 영상의 카드 언어 (대시보드 집계에는 영향 없음)
    private static final String COLLECTION_UI_LANGUAGE = "en";
    private static final Duration YOUTUBE_COLLECTION_PERIOD = Duration.ofDays(7);
    private static final String YOUTUBE_SHORTS_URL_PREFIX = "https://www.youtube.com/shorts/";
    private static final String MESSAGE_SOURCE_REQUIRED = "source must be SAMPLE or YOUTUBE.";
    private static final String MESSAGE_YOUTUBE_KEY_REQUIRED =
            "YOUTUBE_API_KEY is required for YouTube collection. Use the sample collection instead.";
    private static final String MESSAGE_YOUTUBE_QUOTA_EXCEEDED =
            "The YouTube API daily quota is used up, so no new video was collected. Data collected so far is kept.";
    private static final String MESSAGE_COLLECTION_RUNNING = "A collection is already running. Try again shortly.";

    private final AnalysisService analysisService;
    private final SampleVideoCatalog sampleVideoCatalog;
    private final VideoStore videoStore;
    private final YouTubeClient youTubeClient;
    private final CallLogRecorder callLogRecorder;
    private final SeoulitExpansionProperties.Collection collectionProperties;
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
        this.collectionProperties = expansionProperties.collection();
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
            List<AnalysisResponse> analysisResponses = runAnalyses(collectionPlan.analysisCommands());
            int analyzedVideoCount = analysisResponses.size();
            int failedVideoCount = collectionPlan.analysisCommands().size() - analyzedVideoCount;
            log.info("[collection] finished : source={} requested={} analyzed={} failed={} skipped={} {}ms",
                    collectionSource, collectionPlan.requestedVideoCount(), analyzedVideoCount, failedVideoCount,
                    collectionPlan.countSkippedVideos(), stopwatch.measureElapsedMilliseconds());
            return new CollectionResponse(
                    collectionPlan.requestedVideoCount(),
                    analyzedVideoCount,
                    failedVideoCount,
                    collectionPlan.countSkippedVideos(),
                    stopwatch.measureElapsedMilliseconds(),
                    collectionPlan.foundVideoCountsByQuery(),
                    collectionPlan.searchCallCount(),
                    collectionPlan.isQuotaExceeded(),
                    CollectionRunSummarizer.calculateFunnel(analysisResponses),
                    CollectionRunSummarizer.countVideosByLanguage(analysisResponses));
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
        return new CollectionPlan(sampleVideos.size(), analysisCommands, Map.of(), 0, false);
    }

    // 검색 호출(한도 안, 할당량 소진이면 중단) > 중복 제거·한도 적용 > 이미 처리한 영상 제외
    private CollectionPlan planYouTubeCollection() {
        if (!youTubeClient.isConfigured()) {
            throw new SeoulitException(ErrorCode.EXTERNAL_KEY_REQUIRED, MESSAGE_YOUTUBE_KEY_REQUIRED);
        }
        SeoulitExpansionProperties.Youtube youtubeProperties = collectionProperties.youtube();
        int videoCountPerLanguage = collectionProperties.youtubeVideoCountPerLanguage();
        CallTrace callTrace = new CallTrace();
        Instant publishedAfter = Instant.now().minus(YOUTUBE_COLLECTION_PERIOD);
        List<SearchHit> searchHits = new ArrayList<>();
        boolean isQuotaExceeded = false;
        int searchCallCount = 0;
        for (SearchCall searchCall : YouTubeCollectionPlanner.planSearchCalls(
                youtubeProperties.queriesByLanguage(), youtubeProperties.maximumSearchCallCount())) {
            YouTubeSearchResult searchResult = youTubeClient.searchRecentShortVideoIds(
                    searchCall.query(), searchCall.language(), publishedAfter, videoCountPerLanguage, callTrace);
            searchCallCount++;
            if (searchResult.isQuotaExceeded()) {
                isQuotaExceeded = true;
                log.warn("[collection] rejected 429 : youtube quota exceeded after {} search calls", searchCallCount);
                break;
            }
            searchHits.add(new SearchHit(searchCall.language(), searchCall.query(), searchResult.videoIds()));
        }
        callLogRecorder.saveTrace(callTrace, null);
        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(
                searchHits, videoCountPerLanguage, youtubeProperties.totalVideoCount());
        if (isQuotaExceeded && foundVideos.isEmpty()) {
            throw new SeoulitException(ErrorCode.EXTERNAL_QUOTA_LIMIT, MESSAGE_YOUTUBE_QUOTA_EXCEEDED);
        }
        Map<String, Integer> foundVideoCountsByQuery =
                YouTubeCollectionPlanner.countVideosByQuery(searchHits, foundVideos);
        log.info("[collection] searched : calls={} videos={} by_query={}",
                searchCallCount, foundVideos.size(), LogTextSanitizer.sanitize(foundVideoCountsByQuery.toString()));
        List<AnalysisCommand> analysisCommands = foundVideos.stream()
                .filter(foundVideo -> !videoStore.hasAnalyzedVideo(foundVideo.videoId()))
                .map(foundVideo -> AnalysisCommand.createForCollectedUrl(
                        YOUTUBE_SHORTS_URL_PREFIX + foundVideo.videoId(), COLLECTION_UI_LANGUAGE, foundVideo.query()))
                .toList();
        return new CollectionPlan(
                foundVideos.size(), analysisCommands, foundVideoCountsByQuery, searchCallCount, isQuotaExceeded);
    }

    // 성공한 분석의 응답 반환 (1건 실패해도 나머지는 계속)
    private List<AnalysisResponse> runAnalyses(List<AnalysisCommand> analysisCommands) {
        List<CompletableFuture<Optional<AnalysisResponse>>> analysisFutures = analysisCommands.stream()
                .map(analysisCommand -> CompletableFuture.supplyAsync(
                        () -> tryAnalyze(analysisCommand), videoCollectionExecutor))
                .toList();
        return analysisFutures.stream().map(CompletableFuture::join).flatMap(Optional::stream).toList();
    }

    private Optional<AnalysisResponse> tryAnalyze(AnalysisCommand analysisCommand) {
        try {
            return Optional.of(analysisService.analyze(analysisCommand));
        } catch (RuntimeException exception) {
            log.warn("[collection] failed : one video skipped ({})", LogTextSanitizer.sanitize(exception.getMessage()));
            return Optional.empty();
        }
    }

    /**
     * 수집 출처: SAMPLE 예시 캡션, YOUTUBE 실제 검색
     */
    private enum CollectionSource {
        SAMPLE,
        YOUTUBE
    }

    private record CollectionPlan(
            int requestedVideoCount, List<AnalysisCommand> analysisCommands,
            Map<String, Integer> foundVideoCountsByQuery, int searchCallCount, boolean isQuotaExceeded) {

        int countSkippedVideos() {
            return requestedVideoCount - analysisCommands.size();
        }
    }
}
