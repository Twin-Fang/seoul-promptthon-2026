package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.matching.PlaceMatchJudgeService;
import kr.twinfang.seoulit.matching.PlaceSearchService;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoTextCollector;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 엔진 파이프라인 조립: S1 수집 > S2 추출 > S3 검색 > S4 판정 > S5 상세 > S6 실시간 > 저장 > 응답
 * LLM(S2·S4)은 읽고 분류만, 외부 도구 호출은 코드만 수행
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AnalysisService {

    private static final String DEFAULT_UI_LANGUAGE = "en";
    private static final Set<String> SUPPORTED_UI_LANGUAGES = Set.of("en", "ko");
    private static final int MAXIMUM_URL_LENGTH = 500;
    // 붙여 넣는 캡션 길이 한도 (추출에는 앞 4,000자만 사용)
    private static final int MAXIMUM_CAPTION_LENGTH = 20_000;
    private static final String MESSAGE_UNSUPPORTED_UI_LANGUAGE = "uiLanguage must be en or ko.";
    private static final String MESSAGE_INPUT_TOO_LONG = "The link or caption is too long.";

    private final VideoTextCollector videoTextCollector;
    private final PlaceExtractionService placeExtractionService;
    private final PlaceSearchService placeSearchService;
    private final PlaceMatchJudgeService placeMatchJudgeService;
    private final PlaceDetailEnricher placeDetailEnricher;
    private final AnalysisResultStore analysisResultStore;
    private final AnalysisResponseAssembler analysisResponseAssembler;

    /**
     * 여행자 제출 1건 분석: 요청 검증 > 엔진 실행
     */
    public AnalysisResponse analyzeTravelerSubmission(AnalysisRequest analysisRequest) {
        String uiLanguage = resolveUiLanguage(analysisRequest.uiLanguage());
        validateInputLength(analysisRequest);
        return analyze(AnalysisCommand.createForTravelerSubmission(
                analysisRequest.url(), analysisRequest.captionText(), uiLanguage));
    }

    /**
     * 엔진 실행 1회 (실패 시에도 호출 기록 저장)
     */
    public AnalysisResponse analyze(AnalysisCommand analysisCommand) {
        Stopwatch stopwatch = Stopwatch.start();
        CallTrace callTrace = new CallTrace();
        PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace);
        CollectedVideo collectedVideo = null;
        try {
            collectedVideo = collectVideoText(analysisCommand, stepRecorder, callTrace);
            PlaceExtractionResult extractionResult = extractPlaces(collectedVideo, stepRecorder, callTrace);
            List<PlaceOutcome> placeOutcomes =
                    matchAndEnrichPlaces(extractionResult.places(), analysisCommand.uiLanguage(), stepRecorder,
                            callTrace);
            long elapsedMilliseconds = stopwatch.measureElapsedMilliseconds();
            StoredAnalysis storedAnalysis = analysisResultStore.saveCompletedAnalysis(
                    analysisCommand, collectedVideo, extractionResult, placeOutcomes, elapsedMilliseconds, callTrace);
            log.info("[analysis] succeeded : id={} status={} places={} matched={} {}ms",
                    storedAnalysis.analysis().getId(),
                    storedAnalysis.analysis().getStatus(),
                    placeOutcomes.size(),
                    placeOutcomes.stream().filter(PlaceOutcome::isMatched).count(),
                    elapsedMilliseconds);
            return analysisResponseAssembler.assemble(
                    storedAnalysis, collectedVideo, placeOutcomes, stepRecorder.buildSummaries());
        } catch (RuntimeException exception) {
            // 실패 기록 (업무 오류·예상 밖 오류 공통)
            ErrorCode errorCode = exception instanceof SeoulitException seoulitException
                    ? seoulitException.getErrorCode()
                    : ErrorCode.INTERNAL_ERROR;
            log.warn("[analysis] failed {} : {} ({})",
                    errorCode.getHttpStatus().value(),
                    errorCode,
                    LogTextSanitizer.sanitize(exception.getMessage()));
            analysisResultStore.saveFailedAnalysis(
                    analysisCommand, collectedVideo, stopwatch.measureElapsedMilliseconds(), callTrace);
            throw exception;
        }
    }

    // S1
    private CollectedVideo collectVideoText(
            AnalysisCommand analysisCommand, PipelineStepRecorder stepRecorder, CallTrace callTrace) {
        return stepRecorder.runStep(
                PipelineStep.S1,
                () -> videoTextCollector.collect(analysisCommand.collectRequest(), callTrace),
                collectedVideo -> 1);
    }

    // S2
    private PlaceExtractionResult extractPlaces(
            CollectedVideo collectedVideo, PipelineStepRecorder stepRecorder, CallTrace callTrace) {
        return stepRecorder.runStep(
                PipelineStep.S2,
                () -> placeExtractionService.extractPlaces(collectedVideo.videoText(), callTrace),
                extractionResult -> extractionResult.places().size());
    }

    // S3 > S4 > S5 > S6 (장소가 없으면 건너뜀)
    private List<PlaceOutcome> matchAndEnrichPlaces(
            List<ExtractedPlace> extractedPlaces, String uiLanguage, PipelineStepRecorder stepRecorder,
            CallTrace callTrace) {
        if (extractedPlaces.isEmpty()) {
            return List.of();
        }
        List<List<OfficialCandidate>> candidatesByPlaceIndex = stepRecorder.runStep(
                PipelineStep.S3,
                () -> placeSearchService.searchCandidates(extractedPlaces, callTrace),
                candidateLists -> candidateLists.stream().mapToInt(List::size).sum());
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex = stepRecorder.runStep(
                PipelineStep.S4,
                () -> placeMatchJudgeService.judgeMatches(extractedPlaces, candidatesByPlaceIndex, callTrace),
                Map::size);
        Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex = stepRecorder.runStep(
                PipelineStep.S5,
                () -> placeDetailEnricher.resolveOfficialPlaces(matchedCandidateByPlaceIndex, uiLanguage, callTrace),
                Map::size);
        Map<Integer, RealtimeAreaResult> realtimeResultByPlaceIndex = stepRecorder.runStep(
                PipelineStep.S6,
                () -> placeDetailEnricher.findRealtimeAreas(officialPlaceByPlaceIndex, callTrace),
                realtimeResults -> (int) realtimeResults.values().stream()
                        .filter(realtimeResult -> realtimeResult.realtime() != null)
                        .count());
        List<PlaceOutcome> placeOutcomes = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < extractedPlaces.size(); placeIndex++) {
            placeOutcomes.add(new PlaceOutcome(
                    extractedPlaces.get(placeIndex),
                    officialPlaceByPlaceIndex.get(placeIndex),
                    realtimeResultByPlaceIndex.get(placeIndex)));
        }
        return placeOutcomes;
    }

    private String resolveUiLanguage(String requestedUiLanguage) {
        if (requestedUiLanguage == null || requestedUiLanguage.isBlank()) {
            return DEFAULT_UI_LANGUAGE;
        }
        String uiLanguage = requestedUiLanguage.strip().toLowerCase();
        if (!SUPPORTED_UI_LANGUAGES.contains(uiLanguage)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_UNSUPPORTED_UI_LANGUAGE);
        }
        return uiLanguage;
    }

    private void validateInputLength(AnalysisRequest analysisRequest) {
        boolean isUrlTooLong = analysisRequest.url() != null && analysisRequest.url().length() > MAXIMUM_URL_LENGTH;
        boolean isCaptionTooLong = analysisRequest.captionText() != null
                && analysisRequest.captionText().length() > MAXIMUM_CAPTION_LENGTH;
        if (isUrlTooLong || isCaptionTooLong) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_INPUT_TOO_LONG);
        }
    }
}
