package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.citydata.RealtimeDataSource;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.matching.MatchCandidate;
import kr.twinfang.seoulit.matching.MatchJudgementResult;
import kr.twinfang.seoulit.matching.PlaceMatchJudgeService;
import kr.twinfang.seoulit.matching.PlaceSearchResult;
import kr.twinfang.seoulit.matching.PlaceSearchService;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 엔진 뒤쪽 단계: S3 검색 > S4 판정 > S5 상세 > S6 실시간 (장소가 없으면 건너뜀)
 * 시간 한도를 넘긴 단계는 축소 실행: S3 후보 없음, S4 규칙 기반 판정, S5 미확인, S6 생략 (요청은 실패시키지 않음)
 */
@Component
@RequiredArgsConstructor
public class PlaceMatchingPipeline {

    // 필수 단계(S3~S5)에 한도와 무관하게 보장하는 최소 시간
    private static final long MINIMUM_REQUIRED_STEP_MILLISECONDS = 8_000;
    // S6에 보장하는 최소 시간 (한도를 이미 넘겼으면 실행하지 않음)
    private static final long MINIMUM_REALTIME_STEP_MILLISECONDS = 2_000;
    private static final String REASON_TIME_BUDGET_EXCEEDED = "time budget exceeded";

    private final PlaceSearchService placeSearchService;
    private final PlaceMatchJudgeService placeMatchJudgeService;
    private final PlaceDetailEnricher placeDetailEnricher;
    private final StepDeadlineRunner stepDeadlineRunner;

    public PlaceMatchingOutcome matchAndEnrichPlaces(
            List<ExtractedPlace> extractedPlaces, String uiLanguage, PipelineStepRecorder stepRecorder,
            CallTrace callTrace, TimeBudget timeBudget) {
        if (extractedPlaces.isEmpty()) {
            return new PlaceMatchingOutcome(List.of(), placeSearchService.findDefaultRetrievalMode(), null);
        }
        PlaceSearchResult searchResult = searchCandidates(extractedPlaces, stepRecorder, callTrace, timeBudget);
        MatchJudgementResult judgementResult =
                judgeMatches(extractedPlaces, searchResult, stepRecorder, callTrace, timeBudget);
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex = judgementResult.matchedCandidateByPlaceIndex();
        Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex =
                resolveOfficialPlaces(matchedCandidateByPlaceIndex, uiLanguage, stepRecorder, callTrace, timeBudget);
        Map<Integer, RealtimeAreaResult> realtimeResultByPlaceIndex =
                findRealtimeAreas(officialPlaceByPlaceIndex, stepRecorder, callTrace, timeBudget);
        List<PlaceOutcome> placeOutcomes = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < extractedPlaces.size(); placeIndex++) {
            OfficialCandidate matchedCandidate = matchedCandidateByPlaceIndex.get(placeIndex);
            placeOutcomes.add(new PlaceOutcome(
                    extractedPlaces.get(placeIndex),
                    officialPlaceByPlaceIndex.get(placeIndex),
                    realtimeResultByPlaceIndex.get(placeIndex),
                    searchResult.candidatesByPlaceIndex().get(placeIndex),
                    matchedCandidate == null ? null : matchedCandidate.contentId(),
                    searchResult.locatedPlaceByPlaceIndex().get(placeIndex),
                    searchResult.verifiedSourcesByPlaceIndex().getOrDefault(placeIndex, List.of()),
                    searchResult.matchResultByPlaceIndex().get(placeIndex)));
        }
        return new PlaceMatchingOutcome(
                placeOutcomes, searchResult.retrievalMode(), judgementResult.validatedOutput());
    }

    // S3 (시간 초과: 후보 없음)
    private PlaceSearchResult searchCandidates(
            List<ExtractedPlace> extractedPlaces, PipelineStepRecorder stepRecorder, CallTrace callTrace,
            TimeBudget timeBudget) {
        return stepRecorder.runStep(
                PipelineStep.S3,
                () -> stepDeadlineRunner.runWithin(
                        timeBudget.calculateRemainingMillisecondsAtLeast(MINIMUM_REQUIRED_STEP_MILLISECONDS),
                        () -> placeSearchService.searchCandidates(extractedPlaces, callTrace),
                        () -> {
                            stepRecorder.markStepDegraded(PipelineStep.S3, REASON_TIME_BUDGET_EXCEEDED);
                            List<List<MatchCandidate>> emptyCandidateLists =
                                    extractedPlaces.stream().map(place -> List.<MatchCandidate>of()).toList();
                            return new PlaceSearchResult(emptyCandidateLists, RetrievalMode.KEYWORD_ONLY);
                        }),
                PlaceSearchResult::countCandidates,
                searchResult -> searchResult.countCandidates() + " candidates (" + searchResult.retrievalMode() + ")",
                searchResult -> Map.of(
                        PipelineStepFacts.CANDIDATE_COUNT, searchResult.countCandidates(),
                        PipelineStepFacts.RETRIEVAL_MODE, searchResult.retrievalMode().name()));
    }

    // S4: 확정 못 한 장소만 판정 > 확정 장소 합치기 (LLM 실패·시간 초과: 규칙 기반 판정)
    private MatchJudgementResult judgeMatches(
            List<ExtractedPlace> extractedPlaces, PlaceSearchResult searchResult,
            PipelineStepRecorder stepRecorder, CallTrace callTrace, TimeBudget timeBudget) {
        List<List<OfficialCandidate>> candidatesByPlaceIndex = searchResult.toCandidateListsNeedingJudgement();
        Map<Integer, OfficialCandidate> confirmedCandidates = searchResult.findConfirmedCandidates();
        return stepRecorder.runStep(
                PipelineStep.S4,
                () -> stepDeadlineRunner.runWithin(
                        timeBudget.calculateRemainingMillisecondsAtLeast(MINIMUM_REQUIRED_STEP_MILLISECONDS),
                        () -> placeMatchJudgeService.judgeMatches(extractedPlaces, candidatesByPlaceIndex, callTrace)
                                .withConfirmed(confirmedCandidates),
                        () -> {
                            stepRecorder.markStepDegraded(PipelineStep.S4, REASON_TIME_BUDGET_EXCEEDED);
                            return placeMatchJudgeService.judgeByRules(
                                    extractedPlaces, candidatesByPlaceIndex, callTrace, REASON_TIME_BUDGET_EXCEEDED)
                                    .withConfirmed(confirmedCandidates);
                        }),
                judgementResult -> judgementResult.matchedCandidateByPlaceIndex().size(),
                judgementResult -> judgementResult.matchedCandidateByPlaceIndex().size() + " of "
                        + extractedPlaces.size() + " matched",
                judgementResult -> Map.of(
                        PipelineStepFacts.MATCHED_COUNT, judgementResult.matchedCandidateByPlaceIndex().size(),
                        PipelineStepFacts.PLACE_COUNT, extractedPlaces.size()));
    }

    // S5 (시간 초과: 모두 미확인)
    private Map<Integer, ResolvedOfficialPlace> resolveOfficialPlaces(
            Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex, String uiLanguage,
            PipelineStepRecorder stepRecorder, CallTrace callTrace, TimeBudget timeBudget) {
        return stepRecorder.runStep(
                PipelineStep.S5,
                () -> stepDeadlineRunner.runWithin(
                        timeBudget.calculateRemainingMillisecondsAtLeast(MINIMUM_REQUIRED_STEP_MILLISECONDS),
                        () -> placeDetailEnricher.resolveOfficialPlaces(
                                matchedCandidateByPlaceIndex, uiLanguage, callTrace),
                        () -> {
                            stepRecorder.markStepDegraded(PipelineStep.S5, REASON_TIME_BUDGET_EXCEEDED);
                            return Map.<Integer, ResolvedOfficialPlace>of();
                        }),
                Map::size,
                officialPlaceByPlaceIndex -> officialPlaceByPlaceIndex.size() + " official details",
                officialPlaceByPlaceIndex ->
                        Map.of(PipelineStepFacts.OFFICIAL_DETAIL_COUNT, officialPlaceByPlaceIndex.size()));
    }

    // S6 (한도를 이미 넘겼으면 생략, 실행 중 시간 초과도 생략 처리)
    private Map<Integer, RealtimeAreaResult> findRealtimeAreas(
            Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex, PipelineStepRecorder stepRecorder,
            CallTrace callTrace, TimeBudget timeBudget) {
        return stepRecorder.runStep(
                PipelineStep.S6,
                () -> {
                    if (timeBudget.isExceeded()) {
                        return skipRealtimeAreas(officialPlaceByPlaceIndex, stepRecorder);
                    }
                    return stepDeadlineRunner.runWithin(
                            timeBudget.calculateRemainingMillisecondsAtLeast(MINIMUM_REALTIME_STEP_MILLISECONDS),
                            () -> placeDetailEnricher.findRealtimeAreas(officialPlaceByPlaceIndex, callTrace),
                            () -> skipRealtimeAreas(officialPlaceByPlaceIndex, stepRecorder));
                },
                realtimeResults -> (int) realtimeResults.values().stream()
                        .filter(realtimeResult -> realtimeResult.realtime() != null)
                        .count(),
                PlaceMatchingPipeline::describeRealtimeResults,
                PlaceMatchingPipeline::toRealtimeFacts);
    }

    // S6 화면용 값: 실제 도시데이터 수, 예시 값 수
    static Map<String, Object> toRealtimeFacts(Map<Integer, RealtimeAreaResult> realtimeResultByPlaceIndex) {
        return Map.of(
                PipelineStepFacts.LIVE_COUNT,
                (int) countByDataSource(realtimeResultByPlaceIndex, RealtimeDataSource.LIVE),
                PipelineStepFacts.SAMPLE_COUNT,
                (int) countByDataSource(realtimeResultByPlaceIndex, RealtimeDataSource.DEMO));
    }

    private Map<Integer, RealtimeAreaResult> skipRealtimeAreas(
            Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex, PipelineStepRecorder stepRecorder) {
        stepRecorder.markStepDegraded(PipelineStep.S6, REASON_TIME_BUDGET_EXCEEDED);
        Map<Integer, RealtimeAreaResult> skippedResultByPlaceIndex = new HashMap<>();
        officialPlaceByPlaceIndex.keySet().forEach(placeIndex -> skippedResultByPlaceIndex.put(
                placeIndex, RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.TIME_BUDGET_EXCEEDED)));
        return skippedResultByPlaceIndex;
    }

    // 예: "1 live, 2 demo"
    static String describeRealtimeResults(Map<Integer, RealtimeAreaResult> realtimeResultByPlaceIndex) {
        long liveCount = countByDataSource(realtimeResultByPlaceIndex, RealtimeDataSource.LIVE);
        long demoCount = countByDataSource(realtimeResultByPlaceIndex, RealtimeDataSource.DEMO);
        return liveCount + " live, " + demoCount + " demo";
    }

    private static long countByDataSource(
            Map<Integer, RealtimeAreaResult> realtimeResultByPlaceIndex, RealtimeDataSource dataSource) {
        return realtimeResultByPlaceIndex.values().stream()
                .filter(realtimeResult -> realtimeResult.realtime() != null
                        && realtimeResult.realtime().dataSource() == dataSource)
                .count();
    }
}
