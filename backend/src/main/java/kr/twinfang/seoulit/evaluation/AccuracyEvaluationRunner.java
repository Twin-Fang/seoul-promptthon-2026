package kr.twinfang.seoulit.evaluation;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.evaluation.EvaluationResults.AccuracyRunResult;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.matching.MatchJudgementResult;
import kr.twinfang.seoulit.matching.PlaceMatchJudgeService;
import kr.twinfang.seoulit.matching.PlaceSearchResult;
import kr.twinfang.seoulit.matching.PlaceSearchService;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 정확도 평가 실행: 라벨 캡션마다 실제 엔진 S2 추출 > S3 검색 > S4 판정 > 정답과 비교 > 지표 계산
 * 분석(analysis)으로 저장하지 않음 (주간 리포트·대조율 통계에 섞이지 않음). 호출 기록은 실행자가 따로 저장
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AccuracyEvaluationRunner {

    public static final String EVALUATION_SET_LABEL_FORMAT = "team-written evaluation set (%d captions)";
    public static final String EVALUATED_STEPS = "S2~S4";
    // 샘플 수집과 같은 입력 형태
    private static final String CAPTION_LABEL = "Caption: ";
    private static final String RETRIEVAL_MODE_MIXED = "MIXED";

    private final EvaluationCaseCatalog evaluationCaseCatalog;
    private final PlaceExtractionService placeExtractionService;
    private final PlaceSearchService placeSearchService;
    private final PlaceMatchJudgeService placeMatchJudgeService;
    private final ClaudeClient claudeClient;

    /**
     * 평가 1회 (caseExecutor: 캡션 동시 처리, onCaseCompleted: 캡션 1건이 끝날 때마다 호출)
     */
    public AccuracyRunResult run(ExecutorService caseExecutor, CallTrace callTrace, Runnable onCaseCompleted) {
        Stopwatch stopwatch = Stopwatch.start();
        OffsetDateTime startedAt = SeoulTime.toOffsetDateTime(Instant.now());
        List<LabelledVideoCase> labelledCases = evaluationCaseCatalog.findLabelledVideoCases();
        Set<RetrievalMode> usedRetrievalModes = ConcurrentHashMap.newKeySet();
        List<CompletableFuture<AccuracyCaseResult>> caseFutures = labelledCases.stream()
                .map(labelledCase -> CompletableFuture.supplyAsync(() -> {
                    try {
                        return evaluateCase(labelledCase, callTrace, usedRetrievalModes);
                    } finally {
                        onCaseCompleted.run();
                    }
                }, caseExecutor))
                .toList();
        List<AccuracyCaseResult> caseResults = caseFutures.stream().map(CompletableFuture::join).toList();
        List<CallRecord> llmCalls = callTrace.findAll().stream()
                .filter(callRecord -> callRecord.target() == CallTarget.LLM)
                .toList();
        return new AccuracyRunResult(
                EVALUATION_SET_LABEL_FORMAT.formatted(labelledCases.size()),
                labelledCases.size(),
                startedAt,
                SeoulTime.toOffsetDateTime(Instant.now()),
                stopwatch.measureElapsedMilliseconds(),
                claudeClient.findModelName(),
                describeRetrievalMode(usedRetrievalModes),
                EVALUATED_STEPS,
                llmCalls.size(),
                sumTokens(llmCalls, true),
                sumTokens(llmCalls, false),
                (int) caseResults.stream().filter(AccuracyCaseResult::isEngineFailed).count(),
                AccuracyMetrics.calculate(caseResults),
                caseResults);
    }

    // 엔진 호출이 실패한 캡션도 결과에 남김 (정답 장소 전부 놓친 것으로 채점)
    private AccuracyCaseResult evaluateCase(
            LabelledVideoCase labelledCase, CallTrace callTrace, Set<RetrievalMode> usedRetrievalModes) {
        try {
            PlaceExtractionResult extractionResult =
                    placeExtractionService.extractPlaces(CAPTION_LABEL + labelledCase.caption(), null, callTrace);
            List<ExtractedPlace> extractedPlaces = extractionResult.places();
            if (extractedPlaces.isEmpty()) {
                return AccuracyCaseEvaluator.evaluate(labelledCase, List.of());
            }
            PlaceSearchResult searchResult = placeSearchService.searchCandidates(extractedPlaces, callTrace);
            usedRetrievalModes.add(searchResult.retrievalMode());
            MatchJudgementResult judgementResult = placeMatchJudgeService.judgeMatches(
                    extractedPlaces, searchResult.toCandidateListsNeedingJudgement(), callTrace)
                    .withConfirmed(searchResult.findConfirmedCandidates());
            return AccuracyCaseEvaluator.evaluate(
                    labelledCase, toEnginePlaces(extractedPlaces, judgementResult.matchedCandidateByPlaceIndex()));
        } catch (RuntimeException exception) {
            log.warn("[evaluation] failed : accuracy case {} ({})",
                    labelledCase.caseId(), LogTextSanitizer.sanitize(exception.getMessage()));
            return AccuracyCaseEvaluator.evaluateEngineFailure(
                    labelledCase, Objects.toString(exception.getMessage(), exception.getClass().getSimpleName()));
        }
    }

    private List<EnginePlace> toEnginePlaces(
            List<ExtractedPlace> extractedPlaces, Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex) {
        List<EnginePlace> enginePlaces = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < extractedPlaces.size(); placeIndex++) {
            ExtractedPlace extractedPlace = extractedPlaces.get(placeIndex);
            OfficialCandidate matchedCandidate = matchedCandidateByPlaceIndex.get(placeIndex);
            enginePlaces.add(new EnginePlace(
                    extractedPlace.nameOriginal(), extractedPlace.nameKo(), extractedPlace.nameEn(),
                    matchedCandidate == null ? null : matchedCandidate.contentId(),
                    matchedCandidate == null ? null : matchedCandidate.title()));
        }
        return enginePlaces;
    }

    // 모든 캡션이 같은 방식이면 그 이름, 섞였으면 MIXED, 검색을 한 번도 안 했으면 null
    private String describeRetrievalMode(Set<RetrievalMode> usedRetrievalModes) {
        if (usedRetrievalModes.isEmpty()) {
            return null;
        }
        return usedRetrievalModes.size() == 1
                ? usedRetrievalModes.iterator().next().name()
                : RETRIEVAL_MODE_MIXED;
    }

    private long sumTokens(List<CallRecord> llmCalls, boolean isInputTokens) {
        return llmCalls.stream()
                .map(callRecord -> isInputTokens ? callRecord.inputTokens() : callRecord.outputTokens())
                .filter(Objects::nonNull)
                .mapToLong(Integer::longValue)
                .sum();
    }
}
