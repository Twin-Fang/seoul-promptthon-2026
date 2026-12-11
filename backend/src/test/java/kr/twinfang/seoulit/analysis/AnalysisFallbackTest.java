package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.AnalysisResponse.RawModelOutputs;
import kr.twinfang.seoulit.analysis.AnalysisResponse.VideoSummary;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.Coordinate;
import kr.twinfang.seoulit.analysis.MapLinkBuilder.MapLinks;
import kr.twinfang.seoulit.analysis.PipelineStepEvent.StepStatus;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.OrderedRoutePoint;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.RoutePoint;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService.SavedResult;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.TimeBudget;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.extraction.VideoInsight;
import kr.twinfang.seoulit.matching.CandidateSource;
import kr.twinfang.seoulit.matching.MatchCandidate;
import kr.twinfang.seoulit.matching.MatchJudgementResult;
import kr.twinfang.seoulit.matching.PlaceMatchJudgeService;
import kr.twinfang.seoulit.matching.PlaceSearchResult;
import kr.twinfang.seoulit.matching.PlaceSearchService;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoTextCollector;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class AnalysisFallbackTest {

    private static final CollectedVideo CAPTION_VIDEO = new CollectedVideo(
            VideoPlatform.INSTAGRAM_CAPTION, "caption-0123456789abcdef", null, null, null, null, null, null, null, null,
            null, false, "Caption: Gyeongbokgung");
    private static final Instant NOW = Instant.parse("2026-11-25T08:00:00Z");

    private final VideoTextCollector videoTextCollector = mock(VideoTextCollector.class);
    private final PlaceExtractionService placeExtractionService = mock(PlaceExtractionService.class);
    private final PlaceMatchingPipeline placeMatchingPipeline = mock(PlaceMatchingPipeline.class);
    private final AnalysisResultStore analysisResultStore = mock(AnalysisResultStore.class);
    private final SavedAnalysisResultService savedAnalysisResultService = mock(SavedAnalysisResultService.class);
    private final AnalysisService analysisService = new AnalysisService(
            videoTextCollector, placeExtractionService, placeMatchingPipeline, analysisResultStore,
            mock(AnalysisResponseAssembler.class), savedAnalysisResultService, ExpansionPropertiesFixture.create(), mock(AnalysisReuseService.class));

    @Test
    void savedResultPolicyUsesSavedResultOnlyForLlmFailureBeforeExtraction() {
        SeoulitException llmFailure = new SeoulitException(ErrorCode.LLM_FAILED);

        assertThat(SavedResultPolicy.shouldUseSavedResultAfterFailure(llmFailure, true, false)).isTrue();
        assertThat(SavedResultPolicy.shouldUseSavedResultAfterFailure(llmFailure, true, true)).isFalse();
        assertThat(SavedResultPolicy.shouldUseSavedResultAfterFailure(llmFailure, false, false)).isFalse();
        assertThat(SavedResultPolicy.shouldUseSavedResultAfterFailure(
                new SeoulitException(ErrorCode.INVALID_INPUT), true, false)).isFalse();
        assertThat(SavedResultPolicy.shouldUseSavedResultAfterFailure(new IllegalStateException(), true, false)).isFalse();
    }

    @Test
    void savedResultPolicyPrefersDemoInputsOnlyWhenEnabled() {
        assertThat(SavedResultPolicy.shouldPreferSavedResult(true, List.of("abc123"), "abc123")).isTrue();
        assertThat(SavedResultPolicy.shouldPreferSavedResult(false, List.of("abc123"), "abc123")).isFalse();
        assertThat(SavedResultPolicy.shouldPreferSavedResult(true, List.of("abc123"), "other")).isFalse();
    }

    @Test
    void savedResultPolicyReusesOnlyRecentTravelerSubmissions() {
        assertThat(SavedResultPolicy.isRecentEnoughToReuse(true, NOW.minusSeconds(60), NOW, 120)).isTrue();
        assertThat(SavedResultPolicy.isRecentEnoughToReuse(true, NOW.minusSeconds(121), NOW, 120)).isFalse();
        assertThat(SavedResultPolicy.isRecentEnoughToReuse(false, NOW.minusSeconds(60), NOW, 120)).isFalse();
        assertThat(SavedResultPolicy.isRecentEnoughToReuse(true, NOW.minusSeconds(1), NOW, 0)).isFalse();
    }

    @Test
    void returnsSavedResultWhenExtractionFailsAndSavedResultExists() {
        when(videoTextCollector.collect(any(), any())).thenReturn(CAPTION_VIDEO);
        when(placeExtractionService.extractPlaces(any(), any(), any())).thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));
        // 최근 결과 재사용에 걸리지 않게 오래된 저장 결과로 준비
        Analysis oldAnalysis = mock(Analysis.class);
        when(oldAnalysis.getCreatedAt()).thenReturn(Instant.now().minusSeconds(3600));
        when(savedAnalysisResultService.findLatestByInputKey("caption-0123456789abcdef:en"))
                .thenReturn(Optional.of(new SavedResult(oldAnalysis, createResponse().toCachedResult())));

        AnalysisResponse analysisResponse = analysisService.analyze(
                AnalysisCommand.createForTravelerSubmission(null, "Gyeongbokgung", "en"));

        assertThat(analysisResponse.isCachedResult()).isTrue();
        assertThat(analysisResponse.analysisId()).isEqualTo(7L);
        verify(analysisResultStore).saveFailedAnalysis(any(), any(), any(Long.class), any());
        verify(placeMatchingPipeline, never()).matchAndEnrichPlaces(any(), any(), any(), any(), any());
    }

    @Test
    void rethrowsWhenExtractionFailsAndNoSavedResultExists() {
        when(videoTextCollector.collect(any(), any())).thenReturn(CAPTION_VIDEO);
        when(placeExtractionService.extractPlaces(any(), any(), any())).thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));
        when(savedAnalysisResultService.findLatestByInputKey(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> analysisService.analyze(
                AnalysisCommand.createForTravelerSubmission(null, "Gyeongbokgung", "en")))
                .isInstanceOf(SeoulitException.class);
    }

    // 저장한 응답 JSON을 다시 읽어도 같은 내용 (저장 결과·공유 조회의 전제)
    @Test
    void savedResponseJsonRoundTripsWithAllFields() throws Exception {
        ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
        AnalysisResponse analysisResponse = createResponse();

        String responseJson = objectMapper.writeValueAsString(analysisResponse);
        AnalysisResponse restoredResponse = objectMapper.readValue(responseJson, AnalysisResponse.class);

        assertThat(responseJson).contains("\"isCachedResult\":false", "\"shareId\":\"abcDEF123456_-xy\"",
                "\"hasSuspiciousInstruction\":true", "\"isSuccess\":true");
        assertThat(restoredResponse.places()).isEqualTo(analysisResponse.places());
        assertThat(restoredResponse.pipelineSteps()).isEqualTo(analysisResponse.pipelineSteps());
        assertThat(restoredResponse.hasSuspiciousInstruction()).isTrue();
        assertThat(restoredResponse.createdAt()).isEqualTo(analysisResponse.createdAt());
        assertThat(restoredResponse.toCachedResult().isCachedResult()).isTrue();
    }

    private AnalysisResponse createResponse() {
        return new AnalysisResponse(
                7L, AnalysisStatus.SUCCEEDED,
                new VideoSummary("INSTAGRAM_CAPTION", "caption-0123456789abcdef", null, null, null, null, false),
                true, 9000,
                List.of(new PlaceCard(31L, "Gyeongbokgung", "Gyeongbokgung", "attraction", "Gyeongbokgung", "high",
                        MatchStatus.UNVERIFIED, null, null, RealtimeUnavailableReason.NOT_MATCHED, "TEXT", List.of(),
                        null, null, List.of())),
                List.of(new PipelineStepSummary("S1", "Collect video text", 1, 0, 1, null, null, true, "detail",
                        Map.of("characterCount", 46, "hasThumbnail", false))),
                VideoInsight.createEmpty(), "HYBRID", new RawModelOutputs(null, null), "abcDEF123456_-xy",
                OffsetDateTime.parse("2026-11-25T17:00:00+09:00"), false, List.of("MODEL"), null, "en");
    }

    
    @Nested
    class PipelineStepRecorderTest {

    private final CallTrace callTrace = new CallTrace();
    private final List<PipelineStepEvent> publishedEvents = new ArrayList<>();
    private final PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace, publishedEvents::add);

    @Test
    void publishesStartedThenCompletedWithMeasuredValues() {
        stepRecorder.runStep(
                PipelineStep.S2,
                () -> {
                    callTrace.add(CallRecord.createSucceededWithTokens(PipelineStep.S2, "extract_places", 3200, 1, 1962, 328));
                    return List.of("Gamkkotdang", "Gyeongbokgung");
                },
                List::size,
                placeNames -> String.join(", ", placeNames));

        assertThat(publishedEvents).extracting(PipelineStepEvent::status)
                .containsExactly(StepStatus.STARTED, StepStatus.COMPLETED);
        PipelineStepEvent completedEvent = publishedEvents.get(1);
        assertThat(completedEvent.step()).isEqualTo("S2");
        assertThat(completedEvent.label()).isEqualTo("Extract places (Claude, no tools)");
        assertThat(completedEvent.resultCount()).isEqualTo(2);
        assertThat(completedEvent.detail()).isEqualTo("Gamkkotdang, Gyeongbokgung");
        assertThat(completedEvent.inputTokens()).isEqualTo(1962);
        assertThat(completedEvent.outputTokens()).isEqualTo(328);
    }

    @Test
    void startedEventCarriesOnlyStepStatusAndLabelInJson() throws Exception {
        JsonNode startedJson = new ObjectMapper().valueToTree(PipelineStepEvent.createStarted(PipelineStep.S3));

        assertThat(startedJson.fieldNames()).toIterable().containsExactly("step", "status", "label");
        assertThat(startedJson.path("status").asText()).isEqualTo("STARTED");
    }

    @Test
    void publishesFailedAndRethrowsWhenStepThrows() {
        assertThatThrownBy(() -> stepRecorder.runStep(
                PipelineStep.S2,
                () -> {
                    throw new SeoulitException(ErrorCode.LLM_FAILED);
                },
                result -> 0,
                result -> "unused")).isInstanceOf(SeoulitException.class);

        assertThat(publishedEvents).extracting(PipelineStepEvent::status)
                .containsExactly(StepStatus.STARTED, StepStatus.FAILED);
    }

    @Test
    void marksDegradedStepAsFailedAndDescribesFallbackInDetail() {
        stepRecorder.runStep(
                PipelineStep.S4,
                () -> {
                    stepRecorder.markStepDegraded(PipelineStep.S4, "time budget exceeded");
                    callTrace.add(CallRecord.createFallback(
                            PipelineStep.S4, FallbackKind.RULE_BASED_JUDGE, "time budget exceeded"));
                    return 1;
                },
                matchedCount -> matchedCount,
                matchedCount -> matchedCount + " of 2 matched");

        PipelineStepSummary stepSummary = stepRecorder.buildSummaries().get(3);
        assertThat(stepSummary.isSuccess()).isFalse();
        assertThat(stepSummary.callCount()).isZero();
        assertThat(stepSummary.detail()).isEqualTo(
                "1 of 2 matched; degraded: time budget exceeded; fallback: rule-based fallback (time budget exceeded)");
        assertThat(publishedEvents.get(1).status()).isEqualTo(StepStatus.FAILED);
    }

    // 화면용 값: 단계가 낸 값 + 대체 동작 종류 + 시간 한도 축소 여부 (이벤트와 처리 과정 표에 같은 값)
    @Test
    void carriesDetailFactsWithFallbackKindsInEventAndSummary() {
        stepRecorder.runStep(
                PipelineStep.S6,
                () -> {
                    stepRecorder.markStepDegraded(PipelineStep.S6, "time budget exceeded");
                    callTrace.add(CallRecord.createFallback(PipelineStep.S6, FallbackKind.DEMO_CROWD, "key missing"));
                    callTrace.add(CallRecord.createFallback(PipelineStep.S6, FallbackKind.DEMO_CROWD, "key missing"));
                    return 3;
                },
                sampleCount -> sampleCount,
                sampleCount -> "0 live, " + sampleCount + " demo",
                sampleCount -> Map.of(PipelineStepFacts.LIVE_COUNT, 0, PipelineStepFacts.SAMPLE_COUNT, sampleCount));

        Map<String, Object> expectedFacts = Map.of(
                "liveCount", 0, "sampleCount", 3, "fallbacks", List.of("DEMO_CROWD"), "isTimeLimited", true);
        assertThat(publishedEvents.get(1).detailFacts()).isEqualTo(expectedFacts);
        assertThat(stepRecorder.buildSummaries().get(5).detailFacts()).isEqualTo(expectedFacts);
    }

    @Test
    void omitsDetailFactsWhenStepGivesNone() throws Exception {
        stepRecorder.runStep(PipelineStep.S1, () -> 1, result -> result, result -> "done");

        assertThat(stepRecorder.buildSummaries().get(0).detailFacts()).isNull();
        JsonNode completedJson = new ObjectMapper().valueToTree(publishedEvents.get(1));
        assertThat(completedJson.has("detailFacts")).isFalse();
    }

    @Test
    void describesRealtimeFactsByDataSource() {
        assertThat(PlaceMatchingPipeline.toRealtimeFacts(Map.of()))
                .isEqualTo(Map.of("liveCount", 0, "sampleCount", 0));
    }

    @Test
    void mapsExceptionsToStreamErrorEvents() {
        assertThat(AnalysisStreamService.toErrorResponse(new SeoulitException(ErrorCode.LLM_FAILED, "model down")))
                .satisfies(errorResponse -> {
                    assertThat(errorResponse.code()).isEqualTo("LLM_FAILED");
                    assertThat(errorResponse.message()).isEqualTo("model down");
                });
        assertThat(AnalysisStreamService.toErrorResponse(new IllegalStateException("secret detail")).message())
                .isEqualTo(ErrorCode.INTERNAL_ERROR.getDefaultMessage());
    }
}

    
    @Nested
    class RouteVisitTimePlannerTest {

    @Test
    void givesStrictlyIncreasingTimesWhenEveryStopHasTheSameForecasts() {
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 10, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(forecasts, forecasts, forecasts));

        assertThat(suggestedForecasts).extracting(forecast -> forecast.time().getHour()).containsExactly(10, 11, 12);
    }

    @Test
    void choosesQuietestHourAmongNextThreeCandidates() {
        List<CongestionForecast> firstStopForecasts = List.of(
                forecastAt("2026-11-25T10:00:00+09:00", "붐빔"),
                forecastAt("2026-11-25T11:00:00+09:00", "보통"),
                forecastAt("2026-11-25T12:00:00+09:00", "여유"),
                forecastAt("2026-11-25T13:00:00+09:00", "여유"));
        List<CongestionForecast> secondStopForecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 8, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(firstStopForecasts, secondStopForecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(12);
        assertThat(suggestedForecasts.get(1).time().getHour()).isEqualTo(13);
    }

    @Test
    void ignoresQuieterHourOutsideTheThreeCandidateWindow() {
        List<CongestionForecast> forecasts = List.of(
                forecastAt("2026-11-25T10:00:00+09:00", "보통"),
                forecastAt("2026-11-25T11:00:00+09:00", "보통"),
                forecastAt("2026-11-25T12:00:00+09:00", "붐빔"),
                forecastAt("2026-11-25T13:00:00+09:00", "여유"));

        List<CongestionForecast> suggestedForecasts = RouteVisitTimePlanner.planVisitTimes(List.of(forecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(10);
    }

    @Test
    void skipsNightHoursAndContinuesOnNextDayVisitingHours() {
        // 19시부터 16시간: 19, 20, (21~08 방문 시간대 밖), 다음 날 09, 10
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T19:00:00+09:00", 16, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(forecasts, forecasts, forecasts, forecasts));

        assertThat(suggestedForecasts).extracting(forecast -> forecast.time().toString()).containsExactly(
                "2026-11-25T19:00+09:00", "2026-11-25T20:00+09:00", "2026-11-26T09:00+09:00",
                "2026-11-26T10:00+09:00");
    }

    @Test
    void returnsNullForStopAndAllLaterStopsWhenNoVisitingHourRemains() {
        List<CongestionForecast> eveningForecasts = hourlyForecasts("2026-11-25T19:00:00+09:00", 5, "보통");
        List<CongestionForecast> nextDayForecasts = hourlyForecasts("2026-11-26T09:00:00+09:00", 3, "여유");

        List<CongestionForecast> suggestedForecasts = RouteVisitTimePlanner.planVisitTimes(
                List.of(eveningForecasts, eveningForecasts, eveningForecasts, nextDayForecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(19);
        assertThat(suggestedForecasts.get(1).time().getHour()).isEqualTo(20);
        assertThat(suggestedForecasts.get(2)).isNull();
        assertThat(suggestedForecasts.get(3)).isNull();
    }

    @Test
    void returnsNullForEveryStopWhenFirstStopHasNoForecast() {
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 5, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(List.of(), forecasts));

        assertThat(suggestedForecasts).containsExactly(null, null);
    }

    private static List<CongestionForecast> hourlyForecasts(String firstIsoTime, int hourCount, String level) {
        OffsetDateTime firstTime = OffsetDateTime.parse(firstIsoTime);
        List<CongestionForecast> forecasts = new ArrayList<>();
        for (int hourOffset = 0; hourOffset < hourCount; hourOffset++) {
            forecasts.add(new CongestionForecast(firstTime.plusHours(hourOffset), level));
        }
        return forecasts;
    }

    private static CongestionForecast forecastAt(String isoTime, String congestionLevel) {
        return new CongestionForecast(OffsetDateTime.parse(isoTime), congestionLevel);
    }
}

    
    @Nested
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

    
    @Nested
    class MapLinkBuilderTest {

    @Test
    void buildsThreeLinksWithEncodedTitles() {
        MapLinks mapLinks = MapLinkBuilder.buildPlaceLinks("익선동 한옥거리", "Ikseon-dong Hanok Village", 37.5742, 126.9895);

        assertThat(mapLinks.googleMaps()).isEqualTo("https://www.google.com/maps/search/?api=1&query=37.5742,126.9895");
        assertThat(mapLinks.naverMap()).isEqualTo(
                "https://map.naver.com/p/search/%EC%9D%B5%EC%84%A0%EB%8F%99%20%ED%95%9C%EC%98%A5%EA%B1%B0%EB%A6%AC");
        assertThat(mapLinks.kakaoMap())
                .isEqualTo("https://map.kakao.com/link/map/Ikseon-dong%20Hanok%20Village,37.5742,126.9895");
    }

    @Test
    void encodesReservedCharactersAndFallsBackWhenKoreanTitleIsMissing() {
        MapLinks mapLinks = MapLinkBuilder.buildPlaceLinks(null, "Cafe A/B, Seoul & Co?", 37.5, 127.0);

        assertThat(mapLinks.naverMap()).isEqualTo("https://map.naver.com/p/search/Cafe%20A%2FB%2C%20Seoul%20%26%20Co%3F");
        assertThat(mapLinks.kakaoMap()).isEqualTo("https://map.kakao.com/link/map/Cafe%20A%2FB%20%20Seoul%20%26%20Co%3F,37.5,127.0");
    }

    @Test
    void returnsNullWithoutCoordinatesOrTitle() {
        assertThat(MapLinkBuilder.buildPlaceLinks("경복궁", "Gyeongbokgung", null, 126.9)).isNull();
        assertThat(MapLinkBuilder.buildPlaceLinks(null, " ", 37.5, 126.9)).isNull();
    }

    @Test
    void buildsTransitDirectionsWithWaypointsInVisitOrder() {
        String directionsUrl = MapLinkBuilder.buildDirectionsUrl(List.of(
                new Coordinate(37.57, 126.99), new Coordinate(37.58, 126.98), new Coordinate(37.56, 127.0),
                new Coordinate(37.55, 127.01)));

        assertThat(directionsUrl).isEqualTo("https://www.google.com/maps/dir/?api=1&origin=37.57%2C126.99"
                + "&destination=37.55%2C127.01&waypoints=37.58%2C126.98%7C37.56%2C127.0&travelmode=transit");
    }

    @Test
    void omitsWaypointsForTwoStopsAndReturnsNullForOne() {
        assertThat(MapLinkBuilder.buildDirectionsUrl(List.of(new Coordinate(37.57, 126.99), new Coordinate(37.55, 127.01))))
                .isEqualTo("https://www.google.com/maps/dir/?api=1&origin=37.57%2C126.99&destination=37.55%2C127.01"
                        + "&travelmode=transit");
        assertThat(MapLinkBuilder.buildDirectionsUrl(List.of(new Coordinate(37.57, 126.99)))).isNull();
    }

    @Test
    void generatesUrlSafeUniqueShareIds() {
        Set<String> shareIds = new HashSet<>();
        for (int generationCount = 0; generationCount < 5000; generationCount++) {
            String shareId = ShareIdGenerator.generateShareId();
            assertThat(shareId).hasSize(ShareIdGenerator.SHARE_ID_LENGTH).matches("[A-Za-z0-9_-]+");
            assertThat(ShareIdGenerator.isValidShareId(shareId)).isTrue();
            shareIds.add(shareId);
        }
        assertThat(shareIds).hasSize(5000);
        assertThat(ShareIdGenerator.isValidShareId("12")).isFalse();
        assertThat(ShareIdGenerator.isValidShareId("../../etc/passwd!")).isFalse();
        assertThat(ShareIdGenerator.isValidShareId(null)).isFalse();
    }
}

    
    @Nested
    class RouteOrderPlannerTest {

    private static final RoutePoint GYEONGBOKGUNG = new RoutePoint(1L, "Gyeongbokgung", 37.5796, 126.9770);
    private static final RoutePoint SEOUL_TOWER = new RoutePoint(2L, "N Seoul Tower", 37.5512, 126.9882);
    private static final RoutePoint BUKCHON = new RoutePoint(3L, "Bukchon", 37.5826, 126.9836);
    private static final RoutePoint GWANGJANG_MARKET = new RoutePoint(4L, "Gwangjang Market", 37.5701, 126.9996);

    private final RouteOrderPlanner routeOrderPlanner = new RouteOrderPlanner();

    @Test
    void startsFromFirstPlaceAndVisitsNearestNext() {
        List<OrderedRoutePoint> orderedRoutePoints = routeOrderPlanner.orderByNearestNeighbor(
                List.of(GYEONGBOKGUNG, SEOUL_TOWER, BUKCHON, GWANGJANG_MARKET));

        assertThat(orderedRoutePoints)
                .extracting(orderedRoutePoint -> orderedRoutePoint.routePoint().displayName())
                .containsExactly("Gyeongbokgung", "Bukchon", "Gwangjang Market", "N Seoul Tower");
    }

    @Test
    void firstStopHasZeroDistanceAndOthersHavePositiveDistance() {
        List<OrderedRoutePoint> orderedRoutePoints =
                routeOrderPlanner.orderByNearestNeighbor(List.of(GYEONGBOKGUNG, BUKCHON));

        assertThat(orderedRoutePoints.get(0).distanceFromPreviousMeters()).isZero();
        assertThat(orderedRoutePoints.get(1).distanceFromPreviousMeters()).isBetween(500, 800);
    }

    @Test
    void returnsEmptyListForNoPlaces() {
        assertThat(routeOrderPlanner.orderByNearestNeighbor(List.of())).isEmpty();
    }
}

    
    @Nested
    class PlaceKeyBuilderTest {

    @Test
    void buildsOfficialKeyFromBaseId() {
        assertThat(PlaceKeyBuilder.buildOfficialKey("031927")).isEqualTo("official:031927");
        assertThat(PlaceKeyBuilder.isOfficialKey("official:031927")).isTrue();
    }

    @Test
    void buildsNameKeyInLowerCaseWithoutSpacesOrSymbols() {
        assertThat(PlaceKeyBuilder.buildNameKey("Seoul's Best Salt Bread")).isEqualTo("name:seoulsbestsaltbread");
        assertThat(PlaceKeyBuilder.isOfficialKey("name:seoulsbestsaltbread")).isFalse();
    }

    @Test
    void usesFirstNonBlankNameCandidate() {
        assertThat(PlaceKeyBuilder.buildNameKey("", null, "달빛 소금빵 연구소")).isEqualTo("name:달빛소금빵연구소");
    }
}
}
