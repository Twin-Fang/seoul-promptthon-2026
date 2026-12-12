package kr.twinfang.seoulit.timeline;

import java.util.List;
import kr.twinfang.seoulit.analysis.PipelineStepRecorder;
import kr.twinfang.seoulit.analysis.PlaceMatchingOutcome;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.analysis.PlaceOutcome;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import kr.twinfang.seoulit.video.VideoUrlParser;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 타임라인 분석 1건: 링크 확인 > 분석 서버(구간·화면·음성) > 구간별 판독 > 장소 합치기 > 재단 공식 데이터 대조(기존 S3~S6) > 응답
 * 시각은 분석 서버 값, LLM은 읽고 분류만
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TimelineService {

    private static final String DEFAULT_UI_LANGUAGE = "en";
    private static final int MAXIMUM_URL_LENGTH = 500;
    private static final String MESSAGE_UNSUPPORTED_UI_LANGUAGE = "uiLanguage must be one of " + String.join(", ", VisitSeoulLanguages.ALL_LANGUAGES) + ".";
    private static final String MESSAGE_YOUTUBE_LINK_REQUIRED = "Enter a YouTube video or Shorts link.";

    private final VideoUrlParser videoUrlParser;
    private final TimelineAnalyzerClient timelineAnalyzerClient;
    private final TimelineSegmentReader timelineSegmentReader;
    private final TimelineAssembler timelineAssembler;
    private final TimelineResponseBuilder timelineResponseBuilder;
    private final PlaceMatchingPipeline placeMatchingPipeline;
    private final AnalysisResultStore analysisResultStore;
    private final SeoulitExpansionProperties expansionProperties;

    public TimelineResponse analyze(TimelineRequest timelineRequest) {
        String uiLanguage = resolveUiLanguage(timelineRequest.uiLanguage());
        String videoId = parseVideoId(timelineRequest.url());
        String canonicalUrl = videoUrlParser.buildCanonicalUrl(timelineRequest.url(), videoId);
        Stopwatch stopwatch = Stopwatch.start();
        CallTrace callTrace = new CallTrace();
        PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace);
        try {
            TimelineReading timelineReading = readTimeline(canonicalUrl, uiLanguage, callTrace, stepRecorder);
            AnalyzerResult analyzerResult = timelineReading.analyzerResult();
            MergedTimeline mergedTimeline = timelineReading.timeline();
            List<PlaceOutcome> placeOutcomes = matchPlaces(mergedTimeline, uiLanguage, callTrace, stepRecorder);
            long elapsedMilliseconds = stopwatch.measureElapsedMilliseconds();
            log.info("[timeline] succeeded : video={} segments={} places={} {}ms", videoId,
                    mergedTimeline.segments().size(), mergedTimeline.places().size(), elapsedMilliseconds);
            return timelineResponseBuilder.build(
                    mergedTimeline, toOfficialViews(placeOutcomes, uiLanguage),
                    placeOutcomes.stream().map(PlaceOutcome::locatedPlace).toList(), videoId, canonicalUrl, analyzerResult.title(),
                    analyzerResult.durationSeconds(), elapsedMilliseconds, stepRecorder.buildSummaries());
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    /**
     * 분석 서버(구간·화면·음성) > 구간별 판독 > 장소 합치기 (uiLanguage: 장면 설명 언어)
     */
    TimelineReading readTimeline(String canonicalUrl, String uiLanguage, CallTrace callTrace) {
        return readTimeline(canonicalUrl, uiLanguage, callTrace, new PipelineStepRecorder(callTrace));
    }

    // 단계별 시간 기록: S1 분석 서버, S2 구간별 판독
    private TimelineReading readTimeline(
            String canonicalUrl, String uiLanguage, CallTrace callTrace, PipelineStepRecorder stepRecorder) {
        AnalyzerResult analyzerResult = stepRecorder.runStep(
                PipelineStep.S1, () -> timelineAnalyzerClient.analyze(canonicalUrl),
                result -> result.segments().size(), result -> result.segments().size() + " segments");
        List<SegmentReading> readings = stepRecorder.runStep(
                PipelineStep.S2,
                () -> timelineSegmentReader.readAll(analyzerResult.segments(), uiLanguage, callTrace),
                List::size, result -> result.size() + " segment readings");
        return new TimelineReading(
                analyzerResult, timelineAssembler.mergeReadings(analyzerResult.segments(), readings));
    }

    void saveCalls(CallTrace callTrace) {
        analysisResultStore.saveCallsWithoutAnalysis(callTrace);
    }

    record TimelineReading(AnalyzerResult analyzerResult, MergedTimeline timeline) {
    }

    // 합친 장소 > 대조 결과 (merged.places()와 같은 순서)
    private List<PlaceOutcome> matchPlaces(
            MergedTimeline mergedTimeline, String uiLanguage, CallTrace callTrace, PipelineStepRecorder stepRecorder) {
        TimeBudget timeBudget = TimeBudget.startWithSeconds(expansionProperties.fallback().analysisDeadlineSeconds());
        PlaceMatchingOutcome matchingOutcome = placeMatchingPipeline.matchAndEnrichPlaces(
                mergedTimeline.places().stream().map(MergedTimeline.MergedPlace::extractedPlace).toList(),
                uiLanguage, stepRecorder, callTrace, timeBudget);
        return matchingOutcome.placeOutcomes();
    }

    // 대조 실패는 null
    private List<OfficialPlaceView> toOfficialViews(List<PlaceOutcome> placeOutcomes, String uiLanguage) {
        return placeOutcomes.stream()
                .map(PlaceOutcome::resolvedOfficialPlace)
                .map(resolvedPlace -> resolvedPlace == null ? null : resolvedPlace.officialPlaceView().withLocalizedSubwayInfo(uiLanguage))
                .toList();
    }

    private String parseVideoId(String url) {
        if (url == null || url.length() > MAXIMUM_URL_LENGTH) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_YOUTUBE_LINK_REQUIRED);
        }
        return videoUrlParser.parseVideoId(url)
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_YOUTUBE_LINK_REQUIRED));
    }

    private String resolveUiLanguage(String requestedUiLanguage) {
        if (requestedUiLanguage == null || requestedUiLanguage.isBlank()) {
            return DEFAULT_UI_LANGUAGE;
        }
        return VisitSeoulLanguages.findSupportedLanguage(requestedUiLanguage)
                .orElseThrow(() -> new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_UNSUPPORTED_UI_LANGUAGE));
    }
}
