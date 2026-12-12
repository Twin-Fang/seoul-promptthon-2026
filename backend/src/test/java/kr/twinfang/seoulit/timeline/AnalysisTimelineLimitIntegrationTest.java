package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.AnalysisResponseAssembler;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMatchingOutcome;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.analysis.PlaceOutcome;
import kr.twinfang.seoulit.analysis.OfficialCategoryCorrector;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.sceneimage.SceneImageStorage;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.video.VideoUrlParser;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * 타임라인 비어 있던 분석 다시 열기(실제 Spring 컨텍스트, 메모리 H2, 가짜 타임라인 읽기): 새 분석 상한이 가득 차도 타임라인이 만들어지고 상한은 더 쓰지 않음 (#422)
 */
@SpringBootTest(properties = {
    "seoulit.database.url=jdbc:h2:mem:timeline-limit-integration;DB_CLOSE_DELAY=-1",
    "seoulit.database.username=sa",
    "seoulit.database.password=",
    "seoulit.seoul-open-api.key=",
    "seoulit.rate-limit.analysis-per-client-hour=1",
    "seoulit.rate-limit.analysis-per-day=1"
})
@AutoConfigureMockMvc
class AnalysisTimelineLimitIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private AnalysisCostLimiter analysisCostLimiter;
    @Autowired private SavedAnalysisResultService savedAnalysisResultService;
    @Autowired private VideoRepository videoRepository;
    @Autowired private AnalysisRepository analysisRepository;

    // 외부 호출은 가짜: 타임라인 분석 서버, 장소 대조, 장면 이미지 저장
    @MockitoBean private TimelineService timelineService;
    @MockitoBean private PlaceMatchingPipeline placeMatchingPipeline;
    @MockitoBean private SceneImageStorage sceneImageStorage;

    @Test
    void emptyTimelineIsCreatedOnReopenEvenWhenAnalysisLimitIsFull() throws Exception {
        String shareId = saveAnalysisWithoutTimeline();
        ExtractedPlace place = new ExtractedPlace(
                "New Cafe", "", "", PlaceCategory.RESTAURANT, "", "New Cafe", ExtractionConfidence.HIGH);
        when(timelineService.readTimeline(anyString(), anyString(), any())).thenReturn(
                new TimelineService.TimelineReading(
                        new AnalyzerResult("abcdefghijk", "title", 10, List.of()),
                        new MergedTimeline(
                                List.of(new MergedTimeline.MergedSegment(
                                        0, 10, "", "", List.of(), List.of("name:newcafe"), "image")),
                                List.of(new MergedTimeline.MergedPlace(
                                        "name:newcafe", place, List.of(new TimeRange(0, 10)))))));
        when(placeMatchingPipeline.matchAndEnrichPlaces(anyList(), anyString(), any(), any(), any())).thenReturn(
                new PlaceMatchingOutcome(
                        List.of(new PlaceOutcome(place, null, null, List.of(), null, null, List.of())),
                        RetrievalMode.KEYWORD_ONLY, null));
        when(sceneImageStorage.saveScenes(anyString(), anyList())).thenReturn(List.of("/api/scene-images/x/0"));

        // 새 분석이 상한(클라이언트 1건, 하루 1건)을 이미 다 쓴 상태
        analysisCostLimiter.acquire("client-1");
        assertThatThrownBy(() -> analysisCostLimiter.acquire("client-1")).isInstanceOf(SeoulitException.class);

        // 비어 있던 타임라인: 다시 열면 상한 오류 없이 만들어짐
        mockMvc.perform(post("/api/analyses/shared/" + shareId + "/timeline"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeline.segments.length()").value(1));
        // 저장된 타임라인은 이후 조회와 재요청에서 그대로 (읽기 1회)
        mockMvc.perform(post("/api/analyses/shared/" + shareId + "/timeline")).andExpect(status().isOk());
        mockMvc.perform(get("/api/analyses/shared/" + shareId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeline.segments.length()").value(1));
        verify(timelineService, times(1)).readTimeline(anyString(), anyString(), any());

        // 타임라인 요청이 상한을 더 쓰지 않음: 상한은 처음 그대로 가득
        assertThatThrownBy(() -> analysisCostLimiter.acquire("client-1")).isInstanceOf(SeoulitException.class);
    }

    private String saveAnalysisWithoutTimeline() {
        Video video = videoRepository.save(Video.create(
                new CollectedVideo(VideoPlatform.YOUTUBE, "abcdefghijk",
                        "https://www.youtube.com/shorts/abcdefghijk", "title", null, null, null, null, null, null,
                        Instant.now(), false, ""),
                VideoSource.SUBMITTED));
        Analysis analysis = analysisRepository.save(Analysis.create(
                video, "en", AnalysisStatus.NO_PLACE, false, true, 10, RetrievalMode.KEYWORD_ONLY, null));
        savedAnalysisResultService.saveResponseSnapshot(new AnalysisResponse(
                analysis.getId(), AnalysisStatus.NO_PLACE,
                new AnalysisResponse.VideoSummary("YOUTUBE", "abcdefghijk",
                        "https://www.youtube.com/shorts/abcdefghijk", "title", null, null, false),
                false, 10, List.of(), List.of(), null, "KEYWORD_ONLY", null, analysis.getShareId(),
                OffsetDateTime.now(), false, List.of(), null, "en"));
        return analysis.getShareId();
    }
}
