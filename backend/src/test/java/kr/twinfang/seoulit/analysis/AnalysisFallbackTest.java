package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.AnalysisResponse.RawModelOutputs;
import kr.twinfang.seoulit.analysis.AnalysisResponse.VideoSummary;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService.SavedResult;
import kr.twinfang.seoulit.citydata.RealtimeUnavailableReason;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.extraction.VideoInsight;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoTextCollector;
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
            mock(AnalysisResponseAssembler.class), savedAnalysisResultService, ExpansionPropertiesFixture.create());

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

    @Test
    void returnsJustFinishedResultForSameInputWithoutCallingTheModel() {
        when(videoTextCollector.collect(any(), any())).thenReturn(CAPTION_VIDEO);
        Analysis recentAnalysis = mock(Analysis.class);
        when(recentAnalysis.getCreatedAt()).thenReturn(Instant.now().minusSeconds(5));
        when(savedAnalysisResultService.findLatestByInputKey("caption-0123456789abcdef:en"))
                .thenReturn(Optional.of(new SavedResult(recentAnalysis, createResponse().toCachedResult())));

        AnalysisResponse analysisResponse = analysisService.analyze(
                AnalysisCommand.createForTravelerSubmission(null, "Gyeongbokgung", "en"));

        assertThat(analysisResponse.isCachedResult()).isTrue();
        verify(placeExtractionService, never()).extractPlaces(any(), any(), any());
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
}
