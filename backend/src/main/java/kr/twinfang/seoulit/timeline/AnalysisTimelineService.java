package kr.twinfang.seoulit.timeline;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.PipelineStepRecorder;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.analysis.PlaceOutcome;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.sceneimage.SceneImageStorage;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.ExistingPlace;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.NameMatch;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoUrlParser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 저장된 분석에 영상 타임라인 더하기: 저장분 확인 > 타임라인 분석 > 이름 합치기 > 새 장소만 S3~S6 > 장면 캡처 저장 > 저장
 * 같은 공유 ID의 동시 요청은 1건만 분석 (서버 1대 기준), 접속이 끊겨도 분석은 끝까지 저장
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalysisTimelineService {

    private static final String MESSAGE_YOUTUBE_VIDEO_REQUIRED = "This result has no YouTube video.";

    private final SavedAnalysisResultService savedAnalysisResultService;
    private final TimelineService timelineService;
    private final TimelinePlaceMerger timelinePlaceMerger;
    private final TimelineResultStore timelineResultStore;
    private final PlaceMentionRepository placeMentionRepository;
    private final PlaceMatchingPipeline placeMatchingPipeline;
    private final VideoUrlParser videoUrlParser;
    private final SeoulitExpansionProperties expansionProperties;
    private final SceneImageStorage sceneImageStorage;

    // 분석 중인 공유 ID > 결과
    private final Map<String, CompletableFuture<AnalysisResponse>> runningByShareId = new ConcurrentHashMap<>();

    public AnalysisResponse addTimeline(String shareId) {
        AnalysisResponse savedResponse = savedAnalysisResultService.findSharedResult(shareId);
        if (savedResponse.timeline() != null) {
            return savedResponse;
        }
        CompletableFuture<AnalysisResponse> ownFuture = new CompletableFuture<>();
        CompletableFuture<AnalysisResponse> runningFuture = runningByShareId.putIfAbsent(shareId, ownFuture);
        if (runningFuture != null) {
            return joinRunning(runningFuture);
        }
        try {
            AnalysisResponse mergedResponse = analyzeAndSave(shareId);
            ownFuture.complete(mergedResponse);
            return mergedResponse;
        } catch (RuntimeException exception) {
            ownFuture.completeExceptionally(exception);
            throw exception;
        } finally {
            runningByShareId.remove(shareId);
        }
    }

    private AnalysisResponse joinRunning(CompletableFuture<AnalysisResponse> runningFuture) {
        try {
            return runningFuture.join();
        } catch (CompletionException exception) {
            if (exception.getCause() instanceof RuntimeException cause) {
                throw cause;
            }
            throw exception;
        }
    }

    private AnalysisResponse analyzeAndSave(String shareId) {
        // 직전 분석이 막 저장했을 수 있어 다시 확인
        AnalysisResponse savedResponse = savedAnalysisResultService.findSharedResult(shareId);
        if (savedResponse.timeline() != null) {
            return savedResponse;
        }
        String canonicalUrl = toCanonicalUrl(savedResponse.video());
        String uiLanguage = savedResponse.uiLanguageOrDefault();
        Stopwatch stopwatch = Stopwatch.start();
        CallTrace callTrace = new CallTrace();
        boolean isSaved = false;
        try {
            TimelineService.TimelineReading reading =
                    timelineService.readTimeline(canonicalUrl, uiLanguage, callTrace);
            NameMatch nameMatch = timelinePlaceMerger.matchByName(
                    reading.timeline(), findExistingPlaces(savedResponse));
            List<PlaceOutcome> newPlaceOutcomes = matchNewPlaces(nameMatch, uiLanguage, callTrace);
            // 저장 트랜잭션 밖에서 올림 (DB 연결을 붙잡지 않음)
            List<String> sceneImageUrls = sceneImageStorage.saveScenes(
                    shareId,
                    reading.timeline().segments().stream().map(MergedTimeline.MergedSegment::imageBase64).toList());
            AnalysisResponse mergedResponse = timelineResultStore.saveMergedTimeline(
                    savedResponse, reading.timeline(), nameMatch, newPlaceOutcomes,
                    reading.analyzerResult().durationSeconds(), sceneImageUrls, callTrace);
            isSaved = true;
            log.info("[timeline merge] succeeded : analysis={} new={} {}ms", savedResponse.analysisId(),
                    mergedResponse.places().size() - savedResponse.places().size(),
                    stopwatch.measureElapsedMilliseconds());
            return mergedResponse;
        } finally {
            // 실패해도 호출 기록은 남김
            if (!isSaved) {
                timelineService.saveCalls(callTrace);
            }
        }
    }

    private String toCanonicalUrl(AnalysisResponse.VideoSummary video) {
        if (!VideoPlatform.YOUTUBE.name().equals(video.platform()) || video.externalVideoId() == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_YOUTUBE_VIDEO_REQUIRED);
        }
        return videoUrlParser.buildCanonicalUrl(video.url(), video.externalVideoId());
    }

    // 기존 카드의 이름 후보: 화면 이름, 공식 이름, 추출 이름 3종
    private List<ExistingPlace> findExistingPlaces(AnalysisResponse savedResponse) {
        Map<Long, PlaceMention> mentionById = new java.util.HashMap<>();
        placeMentionRepository.findByAnalysisIdWithOfficialPlace(savedResponse.analysisId())
                .forEach(placeMention -> mentionById.put(placeMention.getId(), placeMention));
        return savedResponse.places().stream()
                .map(placeCard -> {
                    PlaceMention mention = mentionById.get(placeCard.placeMentionId());
                    Stream<String> cardNames = Stream.of(
                            placeCard.nameOriginal(), placeCard.displayName(),
                            placeCard.official() == null ? null : placeCard.official().title());
                    Stream<String> mentionNames =
                            mention == null ? Stream.empty() : Stream.of(mention.getNameKo(), mention.getNameEn());
                    return new ExistingPlace(
                            placeCard.placeMentionId(),
                            Stream.concat(cardNames, mentionNames).toList(),
                            placeCard.official() == null ? null : placeCard.official().baseId());
                })
                .toList();
    }

    private List<PlaceOutcome> matchNewPlaces(NameMatch nameMatch, String uiLanguage, CallTrace callTrace) {
        TimeBudget timeBudget = TimeBudget.startWithSeconds(expansionProperties.fallback().analysisDeadlineSeconds());
        return placeMatchingPipeline.matchAndEnrichPlaces(
                        nameMatch.newPlaces().stream().map(MergedTimeline.MergedPlace::extractedPlace).toList(),
                        uiLanguage, new PipelineStepRecorder(callTrace), callTrace, timeBudget)
                .placeOutcomes();
    }
}
