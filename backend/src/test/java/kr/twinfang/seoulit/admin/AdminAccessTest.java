package kr.twinfang.seoulit.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import kr.twinfang.seoulit.dashboard.DashboardController;
import kr.twinfang.seoulit.dashboard.EngineStatusService;
import kr.twinfang.seoulit.dashboard.PlaceIndexController;
import kr.twinfang.seoulit.dashboard.PlaceMentionReviewService;
import kr.twinfang.seoulit.dashboard.ReportExportService;
import kr.twinfang.seoulit.dashboard.ReportSummaryService;
import kr.twinfang.seoulit.dashboard.VideoCollectionService;
import kr.twinfang.seoulit.dashboard.WeeklyReportService;
import kr.twinfang.seoulit.evaluation.EvaluationController;
import kr.twinfang.seoulit.mcpserver.McpServerController;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.mcpserver.McpAccessGuard;
import kr.twinfang.seoulit.mcpserver.McpRequestDispatcher;
import kr.twinfang.seoulit.evaluation.EvaluationService;
import kr.twinfang.seoulit.rag.PlaceIndexService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * 관리자 잠금: 모든 관리자 경로 401, 로그인, 횟수 제한, 토큰 만료·위조
 */
@WebMvcTest(
        controllers = {
            AdminController.class,
            DashboardController.class,
            PlaceIndexController.class,
            EvaluationController.class,
            McpServerController.class
        },
        properties = "seoulit.admin.password=test-only-password")
@Import({AdminSessionTokenService.class, AdminLoginRateLimiter.class, RequestRateLimiter.class})
@EnableConfigurationProperties(SeoulitProperties.class)
class AdminAccessTest {

    private static final List<String> OPEN_PATHS = List.of("/api/admin/auth-status", "/api/admin/login", "/mcp");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RequestMappingHandlerMapping requestMappingHandlerMapping;

    // 컨트롤러가 쓰는 서비스는 호출되지 않거나 빈 응답이면 충분
    @MockitoBean private WeeklyReportService weeklyReportService;
    @MockitoBean private ReportSummaryService reportSummaryService;
    @MockitoBean private ReportExportService reportExportService;
    @MockitoBean private VideoCollectionService videoCollectionService;
    @MockitoBean private PlaceMentionReviewService placeMentionReviewService;
    @MockitoBean private EngineStatusService engineStatusService;
    @MockitoBean private PlaceIndexService placeIndexService;
    @MockitoBean private EvaluationService evaluationService;
    @MockitoBean private McpRequestDispatcher mcpRequestDispatcher;
    @MockitoBean private McpAccessGuard mcpAccessGuard;

    @Test
    void 열린_경로를_뺀_모든_API는_토큰_없이_401() throws Exception {
        int checkedCount = 0;
        for (var mapping : requestMappingHandlerMapping.getHandlerMethods().keySet()) {
            for (String pattern : mapping.getPatternValues()) {
                if (!pattern.startsWith("/api/") || OPEN_PATHS.contains(pattern)) {
                    continue;
                }
                assertThat(pattern).startsWith("/api/admin/");
                for (var requestMethod : mapping.getMethodsCondition().getMethods()) {
                    MockHttpServletRequestBuilder request = MockMvcRequestBuilders.request(
                            HttpMethod.valueOf(requestMethod.name()), pattern.replaceAll("\\{[^}]+}", "1"));
                    mockMvc.perform(request).andExpect(status().isUnauthorized());
                    checkedCount++;
                }
            }
        }
        assertThat(checkedCount).isGreaterThanOrEqualTo(13);
    }

    @Test
    void 상태_확인은_토큰_없이_200() throws Exception {
        mockMvc.perform(get("/api/admin/auth-status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isPasswordRequired").value(true));
    }

    @Test
    void 로그인_토큰으로_조회와_내려받기_통과() throws Exception {
        String responseBody = mockMvc.perform(loginRequest("admin", "test-only-password", "10.0.0.1"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String authorization = "Bearer " + objectMapper.readTree(responseBody).get("token").asText();

        mockMvc.perform(get("/api/admin/engine-status").header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk());
        Mockito.when(reportExportService.exportRankingCsv(null)).thenReturn(new byte[0]);
        Mockito.when(weeklyReportService.resolveWeekStart(null))
                .thenReturn(LocalDate.of(2026, 1, 5));
        mockMvc.perform(get("/api/admin/weekly-report.csv").header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/engine-status").header(HttpHeaders.AUTHORIZATION, authorization + "x"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 틀린_아이디나_비밀번호는_401() throws Exception {
        mockMvc.perform(loginRequest("admin", "wrong", "10.0.0.2")).andExpect(status().isUnauthorized());
        mockMvc.perform(loginRequest("other", "test-only-password", "10.0.0.2"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 로그인_시도는_분당_5회까지() throws Exception {
        for (int attempt = 0; attempt < 5; attempt++) {
            mockMvc.perform(loginRequest("admin", "wrong", "10.0.0.3")).andExpect(status().isUnauthorized());
        }
        mockMvc.perform(loginRequest("admin", "test-only-password", "10.0.0.3"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void 만료되었거나_다른_서버가_만든_토큰은_거부() {
        Instant issuedAt = Instant.parse("2026-01-01T00:00:00Z");
        MutableClock clock = new MutableClock(issuedAt);
        AdminSessionTokenService tokenService = new AdminSessionTokenService(clock);
        String token = tokenService.issueSession().token();

        assertThat(tokenService.isValidToken(token)).isTrue();
        assertThat(new AdminSessionTokenService(clock).isValidToken(token)).isFalse();
        clock.instant = issuedAt.plus(AdminSessionTokenService.SESSION_DURATION);
        assertThat(tokenService.isValidToken(token)).isFalse();
    }

    @Test
    void 비밀번호가_없으면_설정되지_않은_것으로_보고_아이디는_기본값() {
        AdminProperties adminProperties = new AdminProperties("", null);

        assertThat(adminProperties.isConfigured()).isFalse();
        assertThat(adminProperties.username()).isEqualTo("admin");
    }

    private MockHttpServletRequestBuilder loginRequest(String username, String password, String clientAddress)
            throws Exception {
        return post("/api/admin/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                        new AdminController.LoginRequest(username, password)))
                .with(request -> {
                    request.setRemoteAddr(clientAddress);
                    return request;
                });
    }

    private static final class MutableClock extends Clock {
        private Instant instant;

        private MutableClock(Instant instant) {
            this.instant = instant;
        }

        @Override
        public Instant instant() {
            return instant;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
