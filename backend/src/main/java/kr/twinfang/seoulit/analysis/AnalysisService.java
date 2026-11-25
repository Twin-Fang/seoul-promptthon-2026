package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService.SavedResult;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.extraction.SuspiciousInstructionSignal;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoTextCollector;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 엔진 파이프라인 조립: S1 수집 > 저장 결과 확인 > S2 추출 > S3~S6(PlaceMatchingPipeline) > 저장 > 응답
 * LLM(S2·S4)은 읽고 분류만, 외부 도구 호출은 코드만 수행. S2가 끝내 실패하면 같은 입력의 저장 결과로 대체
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
    // S2 요약에 넣는 장소 이름 개수
    private static final int MAXIMUM_DETAIL_NAME_COUNT = 5;

    private final VideoTextCollector videoTextCollector;
    private final PlaceExtractionService placeExtractionService;
    private final PlaceMatchingPipeline placeMatchingPipeline;
    private final AnalysisResultStore analysisResultStore;
    private final AnalysisResponseAssembler analysisResponseAssembler;
    private final SavedAnalysisResultService savedAnalysisResultService;
    private final SeoulitExpansionProperties expansionProperties;

    /**
     * 여행자 제출 1건 분석: 요청 검증 > 엔진 실행
     */
    public AnalysisResponse analyzeTravelerSubmission(AnalysisRequest analysisRequest) {
        return analyzeTravelerSubmission(analysisRequest, PipelineStepListener.NO_OPERATION);
    }

    public AnalysisResponse analyzeTravelerSubmission(AnalysisRequest analysisRequest, PipelineStepListener stepListener) {
        String uiLanguage = resolveUiLanguage(analysisRequest.uiLanguage());
        validateInputLength(analysisRequest);
        return analyze(
                AnalysisCommand.createForTravelerSubmission(
                        analysisRequest.url(), analysisRequest.captionText(), uiLanguage),
                stepListener);
    }

    public AnalysisResponse analyze(AnalysisCommand analysisCommand) {
        return analyze(analysisCommand, PipelineStepListener.NO_OPERATION);
    }

    /**
     * 엔진 실행 1회 (단계 시작·끝을 stepListener에 알림, 실패 시에도 호출 기록 저장)
     */
    public AnalysisResponse analyze(AnalysisCommand analysisCommand, PipelineStepListener stepListener) {
        Stopwatch stopwatch = Stopwatch.start();
        TimeBudget timeBudget = TimeBudget.startWithSeconds(expansionProperties.fallback().analysisDeadlineSeconds());
        CallTrace callTrace = new CallTrace();
        PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace, stepListener);
        CollectedVideo collectedVideo = null;
        PlaceExtractionResult extractionResult = null;
        try {
            collectedVideo = collectVideoText(analysisCommand, stepRecorder, callTrace);
            Optional<AnalysisResponse> reusableResult = findReusableResult(analysisCommand, collectedVideo, callTrace);
            if (reusableResult.isPresent()) {
                analysisResultStore.saveCallsWithoutAnalysis(callTrace);
                return reusableResult.get();
            }
            extractionResult = extractPlaces(collectedVideo, stepRecorder, callTrace);
            PlaceMatchingOutcome matchingOutcome = placeMatchingPipeline.matchAndEnrichPlaces(
                    extractionResult.places(), analysisCommand.uiLanguage(), stepRecorder, callTrace, timeBudget);
            long elapsedMilliseconds = stopwatch.measureElapsedMilliseconds();
            StoredAnalysis storedAnalysis = analysisResultStore.saveCompletedAnalysis(
                    analysisCommand, collectedVideo, extractionResult, matchingOutcome, elapsedMilliseconds, callTrace);
            log.info("[analysis] succeeded : id={} status={} places={} matched={} mode={} {}ms",
                    storedAnalysis.analysis().getId(),
                    storedAnalysis.analysis().getStatus(),
                    matchingOutcome.placeOutcomes().size(),
                    matchingOutcome.placeOutcomes().stream().filter(PlaceOutcome::isMatched).count(),
                    matchingOutcome.retrievalMode(),
                    elapsedMilliseconds);
            AnalysisResponse analysisResponse = analysisResponseAssembler.assemble(
                    storedAnalysis, collectedVideo, extractionResult, matchingOutcome, stepRecorder.buildSummaries());
            savedAnalysisResultService.saveResponseSnapshot(analysisResponse);
            return analysisResponse;
        } catch (RuntimeException exception) {
            return recoverOrRethrow(
                    exception, analysisCommand, collectedVideo, extractionResult != null, stopwatch, callTrace);
        }
    }

    // 실패 처리: 저장 결과 대체 조건이면 저장 결과, 아니면 실패 기록 후 다시 던짐 (호출 기록은 항상 저장)
    private AnalysisResponse recoverOrRethrow(
            RuntimeException exception, AnalysisCommand analysisCommand, CollectedVideo collectedVideo,
            boolean hasExtractionResult, Stopwatch stopwatch, CallTrace callTrace) {
        ErrorCode errorCode = exception instanceof SeoulitException seoulitException
                ? seoulitException.getErrorCode()
                : ErrorCode.INTERNAL_ERROR;
        log.warn("[analysis] failed {} : {} ({})",
                errorCode.getHttpStatus().value(), errorCode, LogTextSanitizer.sanitize(exception.getMessage()));
        Optional<SavedResult> savedResult =
                SavedResultPolicy.shouldUseSavedResultAfterFailure(exception, collectedVideo != null, hasExtractionResult)
                        ? savedAnalysisResultService.findLatestByInputKey(AnalysisInputKey.build(
                                collectedVideo.externalVideoId(), analysisCommand.uiLanguage()))
                        : Optional.empty();
        savedResult.ifPresent(result -> recordSavedResultFallback(result, callTrace, "llm failed at S2"));
        analysisResultStore.saveFailedAnalysis(
                analysisCommand, collectedVideo, stopwatch.measureElapsedMilliseconds(), callTrace);
        return savedResult.map(SavedResult::cachedResponse).orElseThrow(() -> exception);
    }

    // 실호출 전에 저장 결과를 돌려주는 경우 2개: 시연 입력 우선 설정, 방금 끝난 같은 입력의 재요청
    private Optional<AnalysisResponse> findReusableResult(
            AnalysisCommand analysisCommand, CollectedVideo collectedVideo, CallTrace callTrace) {
        SeoulitExpansionProperties.Fallback fallbackProperties = expansionProperties.fallback();
        boolean isDemoInputPreferred = SavedResultPolicy.shouldPreferSavedResult(
                fallbackProperties.isSavedResultPreferredForDemoInputs(),
                fallbackProperties.demoInputVideoIds(),
                collectedVideo.externalVideoId());
        boolean canReuseRecentResult =
                analysisCommand.isSubmittedByTraveler() && fallbackProperties.recentResultReuseSeconds() > 0;
        if (!isDemoInputPreferred && !canReuseRecentResult) {
            return Optional.empty();
        }
        Optional<SavedResult> savedResult = savedAnalysisResultService.findLatestByInputKey(
                AnalysisInputKey.build(collectedVideo.externalVideoId(), analysisCommand.uiLanguage()));
        if (savedResult.isEmpty()) {
            return Optional.empty();
        }
        if (isDemoInputPreferred) {
            recordSavedResultFallback(savedResult.get(), callTrace, "demo input preferred");
            return savedResult.map(SavedResult::cachedResponse);
        }
        boolean isRecentResult = SavedResultPolicy.isRecentEnoughToReuse(
                analysisCommand.isSubmittedByTraveler(), savedResult.get().analysis().getCreatedAt(), Instant.now(),
                fallbackProperties.recentResultReuseSeconds());
        if (isRecentResult) {
            log.info("[analysis] reused : recent result id={}", savedResult.get().analysis().getId());
        }
        return isRecentResult ? savedResult.map(SavedResult::cachedResponse) : Optional.empty();
    }

    private void recordSavedResultFallback(SavedResult savedResult, CallTrace callTrace, String reason) {
        callTrace.add(CallRecord.createFallback(PipelineStep.S2, FallbackKind.SAVED_RESULT, reason));
        log.warn("[fallback] saved result used : {} saved_id={}", reason, savedResult.analysis().getId());
    }

    // S1
    private CollectedVideo collectVideoText(
            AnalysisCommand analysisCommand, PipelineStepRecorder stepRecorder, CallTrace callTrace) {
        return stepRecorder.runStep(
                PipelineStep.S1,
                () -> videoTextCollector.collect(analysisCommand.collectRequest(), callTrace),
                collectedVideo -> 1,
                collectedVideo -> collectedVideo.videoText().length() + " characters of video text"
                        + (collectedVideo.thumbnailUrl() == null ? "" : ", thumbnail"),
                collectedVideo -> Map.of(
                        PipelineStepFacts.CHARACTER_COUNT, collectedVideo.videoText().length(),
                        PipelineStepFacts.HAS_THUMBNAIL, collectedVideo.thumbnailUrl() != null));
    }

    // S2 (썸네일이 있으면 이미지도 함께 전달)
    private PlaceExtractionResult extractPlaces(
            CollectedVideo collectedVideo, PipelineStepRecorder stepRecorder, CallTrace callTrace) {
        return stepRecorder.runStep(
                PipelineStep.S2,
                () -> placeExtractionService.extractPlaces(
                        collectedVideo.videoText(), collectedVideo.thumbnailUrl(), callTrace),
                extractionResult -> extractionResult.places().size(),
                extractionResult -> extractionResult.places().stream()
                        .limit(MAXIMUM_DETAIL_NAME_COUNT)
                        .map(ExtractedPlace::nameOriginal)
                        .reduce((leftName, rightName) -> leftName + ", " + rightName)
                        .orElse("no place found")
                        + describeSuspiciousInstruction(extractionResult.suspiciousInstructionSignals()),
                AnalysisService::toExtractionFacts);
    }

    // S2 화면용 값: 장소 이름(앞 5개), 장소 수, 지시문 의심 신호(있을 때만)
    static Map<String, Object> toExtractionFacts(PlaceExtractionResult extractionResult) {
        Map<String, Object> extractionFacts = new LinkedHashMap<>();
        extractionFacts.put(PipelineStepFacts.PLACE_NAMES, extractionResult.places().stream()
                .limit(MAXIMUM_DETAIL_NAME_COUNT)
                .map(ExtractedPlace::nameOriginal)
                .toList());
        extractionFacts.put(PipelineStepFacts.PLACE_COUNT, extractionResult.places().size());
        if (!extractionResult.suspiciousInstructionSignals().isEmpty()) {
            extractionFacts.put(PipelineStepFacts.IGNORED_INSTRUCTION_SIGNALS,
                    extractionResult.suspiciousInstructionSignals().stream().map(Enum::name).toList());
        }
        return extractionFacts;
    }

    // 인젝션 의심 표기: 걸린 신호를 여행자가 읽는 말로 (없으면 빈 문자열)
    static String describeSuspiciousInstruction(List<SuspiciousInstructionSignal> signals) {
        if (signals.isEmpty()) {
            return "";
        }
        boolean isFlaggedByModel = signals.contains(SuspiciousInstructionSignal.MODEL);
        boolean isFlaggedByPattern = signals.contains(SuspiciousInstructionSignal.PATTERN);
        String flaggedBy = isFlaggedByModel && isFlaggedByPattern
                ? "the AI reader and the keyword check"
                : isFlaggedByModel ? "the AI reader" : "the keyword check";
        return "; instruction-like text ignored (flagged by " + flaggedBy + ")";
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
