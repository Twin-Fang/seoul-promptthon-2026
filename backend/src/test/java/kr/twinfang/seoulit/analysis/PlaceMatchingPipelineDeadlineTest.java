package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.matching.CandidateSource;
import kr.twinfang.seoulit.matching.MatchCandidate;
import kr.twinfang.seoulit.matching.MatchJudgementResult;
import kr.twinfang.seoulit.matching.PlaceMatchJudgeService;
import kr.twinfang.seoulit.matching.PlaceSearchResult;
import kr.twinfang.seoulit.matching.PlaceSearchService;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

class PlaceMatchingPipelineDeadlineTest {

    private static final ExtractedPlace GYEONGBOKGUNG = new ExtractedPlace(
            "Gyeongbokgung", "경복궁", "Gyeongbokgung", PlaceCategory.ATTRACTION, "Jongno", "Gyeongbokgung",
            ExtractionConfidence.HIGH);
    private static final OfficialCandidate CANDIDATE =
            new OfficialCandidate("KOP000072", "ko", "attraction", "경복궁", "", "서울", 37.5796, 126.977);

    private final ExecutorService executorService = Executors.newCachedThreadPool();
    private final PlaceSearchService placeSearchService = mock(PlaceSearchService.class);
    private final PlaceMatchJudgeService placeMatchJudgeService = mock(PlaceMatchJudgeService.class);
    private final PlaceDetailEnricher placeDetailEnricher = mock(PlaceDetailEnricher.class);
    private final StepDeadlineRunner stepDeadlineRunner = new StepDeadlineRunner(executorService);
    private final PlaceMatchingPipeline placeMatchingPipeline = new PlaceMatchingPipeline(
            placeSearchService, placeMatchJudgeService, placeDetailEnricher, stepDeadlineRunner);

    @AfterEach
    void shutDownExecutor() {
        executorService.shutdownNow();
    }

    @Test
    void returnsFallbackWhenStepExceedsTimeout() {
        String slowResult = stepDeadlineRunner.runWithin(50, () -> {
            sleepQuietly(2000);
            return "live";
        }, () -> "fallback");
        String fastResult = stepDeadlineRunner.runWithin(2000, () -> "live", () -> "fallback");

        assertThat(slowResult).isEqualTo("fallback");
        assertThat(fastResult).isEqualTo("live");
    }

    // 시간 한도를 이미 넘겼으면 S6은 실행하지 않고 FAILED로 표시, 요청은 성공
    @Test
    void skipsRealtimeStepWhenBudgetIsExceededButKeepsMatchedPlaces() {
        ResolvedOfficialPlace resolvedPlace = new ResolvedOfficialPlace(
                mock(OfficialPlace.class), mock(OfficialPlaceView.class));
        when(placeSearchService.searchCandidates(any(), any())).thenReturn(new PlaceSearchResult(
                List.of(List.of(new MatchCandidate(CANDIDATE, CandidateSource.BOTH, 0.7))), RetrievalMode.HYBRID));
        when(placeMatchJudgeService.judgeMatches(any(), any(), any()))
                .thenReturn(new MatchJudgementResult(Map.of(0, CANDIDATE), null, false));
        when(placeDetailEnricher.resolveOfficialPlaces(any(), any(), any())).thenReturn(Map.of(0, resolvedPlace));
        CallTrace callTrace = new CallTrace();
        PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace);

        PlaceMatchingOutcome matchingOutcome = placeMatchingPipeline.matchAndEnrichPlaces(
                List.of(GYEONGBOKGUNG), "en", stepRecorder, callTrace, TimeBudget.startWithSeconds(0));

        PlaceOutcome placeOutcome = matchingOutcome.placeOutcomes().get(0);
        assertThat(placeOutcome.isMatched()).isTrue();
        assertThat(placeOutcome.realtimeResult().unavailableReason())
                .isEqualTo(RealtimeUnavailableReason.TIME_BUDGET_EXCEEDED);
        verify(placeDetailEnricher, never()).findRealtimeAreas(any(), any());
        List<PipelineStepSummary> stepSummaries = stepRecorder.buildSummaries();
        assertThat(stepSummaries.get(5).isSuccess()).isFalse();
        assertThat(stepSummaries.get(5).detail()).contains("degraded: time budget exceeded");
        assertThat(stepSummaries.get(4).isSuccess()).isTrue();
    }

    private void sleepQuietly(long milliseconds) {
        try {
            Thread.sleep(milliseconds);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
    }
}
