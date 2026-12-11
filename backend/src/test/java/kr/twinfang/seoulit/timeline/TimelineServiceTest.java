package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.analysis.PipelineStepSummary;
import kr.twinfang.seoulit.analysis.PlaceMatchingOutcome;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.video.VideoUrlParser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TimelineServiceTest {

    private static final String VIDEO_ID = "abcdefghijk";
    private static final long ANALYZER_DELAY_MILLISECONDS = 30;

    private final VideoUrlParser videoUrlParser = mock(VideoUrlParser.class);
    private final TimelineAnalyzerClient timelineAnalyzerClient = mock(TimelineAnalyzerClient.class);
    private final TimelineSegmentReader timelineSegmentReader = mock(TimelineSegmentReader.class);
    private final TimelineAssembler timelineAssembler = mock(TimelineAssembler.class);
    private final PlaceMatchingPipeline placeMatchingPipeline = mock(PlaceMatchingPipeline.class);
    private final AnalysisResultStore analysisResultStore = mock(AnalysisResultStore.class);

    private TimelineService timelineService;

    @BeforeEach
    void setUp() throws Exception {
        timelineService = new TimelineService(
                videoUrlParser, timelineAnalyzerClient, timelineSegmentReader, timelineAssembler,
                new TimelineResponseBuilder(), placeMatchingPipeline, analysisResultStore,
                ExpansionPropertiesFixture.create());
        when(videoUrlParser.parseVideoId(anyString())).thenReturn(Optional.of(VIDEO_ID));
        when(videoUrlParser.buildCanonicalUrl(anyString(), anyString())).thenReturn("https://youtu.be/" + VIDEO_ID);
        when(timelineAnalyzerClient.analyze(anyString())).thenAnswer(invocation -> {
            Thread.sleep(ANALYZER_DELAY_MILLISECONDS);
            return new AnalyzerResult(VIDEO_ID, "title", 30.0, List.of());
        });
        when(timelineSegmentReader.readAll(any(), anyString(), any())).thenReturn(List.of());
        when(timelineAssembler.mergeReadings(any(), any())).thenReturn(new MergedTimeline(List.of(), List.of()));
        when(placeMatchingPipeline.matchAndEnrichPlaces(any(), anyString(), any(), any(), any()))
                .thenReturn(new PlaceMatchingOutcome(List.of(), null, null));
    }

    @Test
    @DisplayName("analyze: 응답에 단계별 시간이 S1~S6 순서로 실린다")
    void analyze_returnsPipelineStepsInOrder() {
        TimelineResponse response = timelineService.analyze(new TimelineRequest("https://youtu.be/" + VIDEO_ID, "en"));

        assertThat(response.pipelineSteps()).extracting(PipelineStepSummary::step)
                .containsExactly("S1", "S2", "S3", "S4", "S5", "S6");
    }

    @Test
    @DisplayName("analyze: 분석 서버 단계(S1)의 소요 시간이 실제 호출 시간만큼 기록된다")
    void analyze_recordsAnalyzerStepDuration() {
        TimelineResponse response = timelineService.analyze(new TimelineRequest("https://youtu.be/" + VIDEO_ID, "en"));

        PipelineStepSummary analyzerStep = response.pipelineSteps().get(0);
        assertThat(analyzerStep.durationMilliseconds()).isGreaterThanOrEqualTo(ANALYZER_DELAY_MILLISECONDS);
        assertThat(analyzerStep.isSuccess()).isTrue();
    }

    @Test
    @DisplayName("TimelineResponse: 예전 4개 값 생성과 pipelineSteps 없는 JSON은 pipelineSteps가 null이다")
    void timelineResponse_withoutPipelineSteps_isNull() throws Exception {
        TimelineResponse built = new TimelineResponse(
                new TimelineResponse.Video(VIDEO_ID, "u", "t", 1.0), List.of(), List.of(), 5);
        TimelineResponse parsed = new com.fasterxml.jackson.databind.ObjectMapper().readValue(
                "{\"video\":{\"videoId\":\"v\",\"url\":\"u\",\"title\":\"t\",\"durationSeconds\":1.0},"
                        + "\"segments\":[],\"places\":[],\"elapsedMilliseconds\":5}",
                TimelineResponse.class);

        assertThat(built.pipelineSteps()).isNull();
        assertThat(parsed.pipelineSteps()).isNull();
    }
}
