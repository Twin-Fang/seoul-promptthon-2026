package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.admin.AdminSessionTokenService;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * 뜨는 지역 저장본(실제 Spring 컨텍스트, 메모리 H2): 첫 응답이 operator_snapshot 에 저장되고,
 * 데이터 서버가 안 될 때의 빈 응답은 저장되지 않음
 */
@SpringBootTest(properties = {
    "seoulit.admin.password=test-only-password",
    "seoulit.database.url=jdbc:h2:mem:operator-snapshot-cache;DB_CLOSE_DELAY=-1",
    "seoulit.database.username=sa",
    "seoulit.database.password=",
    "seoulit.seoul-open-api.key="
})
@AutoConfigureMockMvc
class OperatorSnapshotCacheWebTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AdminSessionTokenService adminSessionTokenService;
    @Autowired private VideoRepository videoRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private PlaceMentionRepository placeMentionRepository;
    @Autowired private OperatorSnapshotRepository snapshotRepository;

    @MockitoBean private VisitSeoulMcpClient visitSeoulMcpClient;

    @Test
    void savesAreasSnapshotOnlyWhenAvailableAndServesItAgain() throws Exception {
        // 데이터 서버가 안 될 때: 응답은 오지만 저장하지 않음
        mockMvc.perform(asAdmin(get("/api/admin/operator/areas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false));
        assertThat(snapshotRepository.findById("areas")).isEmpty();

        // 데이터 서버가 되면 첫 응답을 저장
        PlaceMention placeMention = saveRecentMention();
        when(visitSeoulMcpClient.callTool(eq("get_visit_rates"), any()))
                .thenReturn(Optional.of(objectMapper.readTree("""
                        {"source":"2025 서울관광 실태조사","sourceUrl":"https://example.org","sampleSize":3000,
                         "places":[{"name":"홍대","visitRate":5.0,"latitude":37.55,"longitude":126.92}]}
                        """)));
        when(visitSeoulMcpClient.callTool(eq("find_place_area"), any()))
                .thenReturn(Optional.of(objectMapper.valueToTree(Map.of(
                        "results", List.of(Map.of(
                                "key", placeMention.getPlaceKey(), "status", "ok", "areaName", "홍대",
                                "basis", "ai"))))));
        mockMvc.perform(asAdmin(get("/api/admin/operator/areas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(true))
                .andExpect(jsonPath("$.areas[0].name").value("홍대"));
        assertThat(snapshotRepository.findById("areas")).isPresent();

        // 다음 요청은 저장본을 받음 (뒤 갱신이 진행 중이어도 같은 모양)
        mockMvc.perform(asAdmin(get("/api/admin/operator/areas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(true))
                .andExpect(jsonPath("$.areas[0].name").value("홍대"));
    }

    private MockHttpServletRequestBuilder asAdmin(MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + adminSessionTokenService.issueSession().token());
    }

    private PlaceMention saveRecentMention() {
        Video video = videoRepository.save(Video.create(
                new CollectedVideo(VideoPlatform.YOUTUBE, "recent", null, "title", null, null, null, null, null,
                        null, Instant.now(), false, ""),
                VideoSource.COLLECTED));
        Analysis analysis =
                analysisRepository.save(Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, false, 0, null, null));
        return placeMentionRepository.save(PlaceMention.create(
                analysis,
                new ExtractedPlace("감꽃당", "감꽃당", "", PlaceCategory.ATTRACTION, "", "evidence",
                        ExtractionConfidence.HIGH),
                null));
    }
}
