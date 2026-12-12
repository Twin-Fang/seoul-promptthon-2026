package kr.twinfang.seoulit.operator;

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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * 운영자 API: 전체 컨텍스트 기동(메모리 H2, 데이터 서버는 가짜), 잠금, 입력 검사, 응답 형식
 */
@SpringBootTest(properties = {
    "seoulit.admin.password=test-only-password",
    "seoulit.database.url=jdbc:h2:mem:operator-access;DB_CLOSE_DELAY=-1",
    "seoulit.database.username=sa",
    "seoulit.database.password=",
    "seoulit.seoul-open-api.key=",
    // 데이터를 바꿔 가며 확인하므로 저장본 캐시는 끔
    "seoulit.operator.snapshot-cache-enabled=false"
})
@AutoConfigureMockMvc
class OperatorAccessTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AdminSessionTokenService adminSessionTokenService;
    @Autowired private VideoRepository videoRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private PlaceMentionRepository placeMentionRepository;

    // 외부 데이터 서버는 부르지 않음 (설정 안 한 도구는 빈 값 = 사용 불가)
    @MockitoBean private VisitSeoulMcpClient visitSeoulMcpClient;

    // 같은 컨텍스트(메모리 H2)를 쓰는 검사끼리 저장한 영상이 섞이지 않게 비움
    @BeforeEach
    void clearSavedAnalyses() {
        placeMentionRepository.deleteAll();
        analysisRepository.deleteAll();
        videoRepository.deleteAll();
    }

    @Test
    void rejectsTodoRequestWithoutAdminToken() throws Exception {
        mockMvc.perform(get("/api/admin/operator/todos")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/operator/related").param("name", "감꽃당"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/operator/updates")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/operator/areas")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/operator/briefing")).andExpect(status().isUnauthorized());
    }

    @Test
    void reportsBriefingUnavailableWhenNothingToSummarize() throws Exception {
        mockMvc.perform(asAdmin(get("/api/admin/operator/briefing")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false))
                .andExpect(jsonPath("$.summary").value(""))
                .andExpect(jsonPath("$.sections").isEmpty());
    }

    @Test
    void reportsAreasUnavailableWhenToolsAreMissing() throws Exception {
        mockMvc.perform(asAdmin(get("/api/admin/operator/areas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false))
                .andExpect(jsonPath("$.areas").isEmpty())
                .andExpect(jsonPath("$.outsideAreas").isEmpty());
    }

    @Test
    void returnsAreasBuiltFromSavedMentionsWithShape() throws Exception {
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
                .andExpect(jsonPath("$.source").doesNotExist())
                .andExpect(jsonPath("$.totalVideoCount").value(1))
                .andExpect(jsonPath("$.minimumVideoCount").value(3))
                .andExpect(jsonPath("$.risingMultiple").value(2.0))
                .andExpect(jsonPath("$.pendingPlaceCount").value(0))
                .andExpect(jsonPath("$.aiEstimatedPlaceCount").value(1))
                .andExpect(jsonPath("$.areas[0].name").value("홍대"))
                .andExpect(jsonPath("$.areas[0].latitude").value(37.55))
                .andExpect(jsonPath("$.areas[0].visitRate").doesNotExist())
                .andExpect(jsonPath("$.areas[0].videoCount").value(1))
                .andExpect(jsonPath("$.areas[0].weeklyVideoCounts.length()").value(8))
                .andExpect(jsonPath("$.areas[0].recentVideoCount").value(1))
                .andExpect(jsonPath("$.areas[0].previousVideoCount").value(0))
                .andExpect(jsonPath("$.areas[0].multiple").value(1.0))
                .andExpect(jsonPath("$.areas[0].places[0].placeKey").value(placeMention.getPlaceKey()))
                .andExpect(jsonPath("$.areas[0].isRising").value(false))
                .andExpect(jsonPath("$.areas[0].aiEstimatedPlaceCount").value(1))
                .andExpect(jsonPath("$.areas[0].placeKeys[0]").value(placeMention.getPlaceKey()))
                .andExpect(jsonPath("$.outsideAreas").isEmpty());
    }

    @Test
    void rejectsUpdatePageBelowOne() throws Exception {
        mockMvc.perform(asAdmin(get("/api/admin/operator/updates").param("page", "0")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void returnsUpdatesFromDataServerWithShape() throws Exception {
        when(visitSeoulMcpClient.callTool(eq("list_visit_seoul_updates"), eq(Map.of("page", 2, "pageSize", 20))))
                .thenReturn(Optional.of(objectMapper.readTree("""
                        {"page":2,"pageSize":20,"hasNext":false,"totalCount":21,
                         "updates":[{"cid":"1001","type":"UPDATE","occurredAt":"2026-12-01T09:30:00+09:00","title":null,"url":null}]}
                        """)));

        mockMvc.perform(asAdmin(get("/api/admin/operator/updates").param("page", "2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(true))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.pageSize").value(20))
                .andExpect(jsonPath("$.hasNext").value(false))
                .andExpect(jsonPath("$.totalCount").value(21))
                .andExpect(jsonPath("$.updates[0].cid").value("1001"))
                .andExpect(jsonPath("$.updates[0].type").value("UPDATE"))
                .andExpect(jsonPath("$.updates[0].title").isEmpty())
                .andExpect(jsonPath("$.updates[0].url").isEmpty());
    }

    @Test
    void reportsUpdatesUnavailableWhenToolIsMissing() throws Exception {
        mockMvc.perform(asAdmin(get("/api/admin/operator/updates")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isAvailable").value(false))
                .andExpect(jsonPath("$.updates").isEmpty());
    }

    @Test
    void rejectsRelatedNameThatIsBlankOrLongerThan100() throws Exception {
        for (String name : List.of("", "   ", "가".repeat(101))) {
            mockMvc.perform(asAdmin(get("/api/admin/operator/related").param("name", name)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
        }
        mockMvc.perform(asAdmin(get("/api/admin/operator/related")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INPUT"));
    }

    @Test
    void returnsRelatedContentFromDataServer() throws Exception {
        when(visitSeoulMcpClient.callTool(eq("find_related_content"), eq(Map.of("name", "가".repeat(100)))))
                .thenReturn(Optional.of(objectMapper.readTree("""
                        {"status":"ok","items":[{"id":"1","title":"감꽃당","relation":"same","reason":"같은 곳","url":null}]}
                        """)));

        mockMvc.perform(asAdmin(get("/api/admin/operator/related").param("name", "가".repeat(100))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.items[0].relation").value("same"))
                .andExpect(jsonPath("$.items[0].url").isEmpty());
    }

    @Test
    void returnsTodoListsBuiltFromSavedMentions() throws Exception {
        PlaceMention placeMention = saveRecentMention();
        when(visitSeoulMcpClient.callTool(eq("check_places"), any()))
                .thenReturn(Optional.of(objectMapper.valueToTree(Map.of(
                        "results", List.of(Map.of("key", placeMention.getPlaceKey(), "status", "unconfirmed"))))));

        mockMvc.perform(asAdmin(get("/api/admin/operator/todos")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.periodStart").isString())
                .andExpect(jsonPath("$.periodEnd").isString())
                .andExpect(jsonPath("$.totalVideoCount").value(1))
                .andExpect(jsonPath("$.isVisitSeoulCheckAvailable").value(false))
                .andExpect(jsonPath("$.uncheckedPlaceCount").value(0))
                .andExpect(jsonPath("$.newContent").isEmpty())
                .andExpect(jsonPath("$.translate").isEmpty())
                .andExpect(jsonPath("$.outdated").isEmpty())
                .andExpect(jsonPath("$.verify[0].placeKey").value(placeMention.getPlaceKey()))
                .andExpect(jsonPath("$.verify[0].displayName").value("감꽃당"))
                .andExpect(jsonPath("$.verify[0].names[0]").value("감꽃당"))
                .andExpect(jsonPath("$.verify[0].areaHint").isEmpty())
                .andExpect(jsonPath("$.verify[0].videoCount").value(1))
                .andExpect(jsonPath("$.verify[0].videoCountByLanguage.unknown").value(1))
                .andExpect(jsonPath("$.verify[0].missingLanguages").isEmpty())
                .andExpect(jsonPath("$.verify[0].lastUpdatedOn").isEmpty())
                .andExpect(jsonPath("$.verify[0].visitSeoulUrl").isEmpty())
                .andExpect(jsonPath("$.verify[0].isRegistered").value(false))
                .andExpect(jsonPath("$.verify[0].videos[0].title").value("title"))
                .andExpect(jsonPath("$.verify[0].videos[0].publishedOn").isString())
                .andExpect(jsonPath("$.verify[0].videos[0].evidence").value("evidence"));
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
