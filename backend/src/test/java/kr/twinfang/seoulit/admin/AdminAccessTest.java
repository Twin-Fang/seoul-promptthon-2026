package kr.twinfang.seoulit.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSetting;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingChange;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingHistory;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingList;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingUpdateRequest;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import kr.twinfang.seoulit.common.SeoulitException;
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
import kr.twinfang.seoulit.visitseoul.McpResponseException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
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
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * 관리자 잠금: 모든 관리자 경로 401, 로그인, 횟수 제한, 토큰 만료·위조, AI 판정 프롬프트 API
 */
@WebMvcTest(
        controllers = {
            AdminController.class,
            DashboardController.class,
            PromptSettingController.class,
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
    @MockitoBean private PromptSettingService promptSettingService;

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
        assertThat(checkedCount).isGreaterThanOrEqualTo(16);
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
    void 로그인_토큰으로_프롬프트_수정_요청이_서비스까지_전달() throws Exception {
        String responseBody = mockMvc.perform(loginRequest("admin", "test-only-password", "10.0.0.4"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String authorization = "Bearer " + objectMapper.readTree(responseBody).get("token").asText();
        PromptSettingUpdateRequest updateRequest = new PromptSettingUpdateRequest("새 지시문", "기준 조정");
        Mockito.when(promptSettingService.updateSetting("placeAreaJudgePrompt", updateRequest))
                .thenReturn(new PromptSetting("placeAreaJudgePrompt", "지역 판정", "새 지시문", "기본", true,
                        "2026-12-21T01:00:00.000Z"));

        mockMvc.perform(put("/api/admin/prompts/placeAreaJudgePrompt")
                        .header(HttpHeaders.AUTHORIZATION, authorization)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.value").value("새 지시문"))
                .andExpect(jsonPath("$.isOverridden").value(true))
                .andExpect(jsonPath("$.defaultValue").value("기본"));
        mockMvc.perform(put("/api/admin/prompts/placeAreaJudgePrompt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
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

    // 프롬프트 설정 중계: 입력 검사, 바꾼 사람, 이력 건수, 데이터 서버 오류 > 화면 오류
    @Nested
    class PromptSettingServiceTest {

        private final VisitSeoulMcpClient visitSeoulMcpClient = Mockito.mock(VisitSeoulMcpClient.class);
        private final PromptSettingService service =
                new PromptSettingService(visitSeoulMcpClient, new AdminProperties("operator", "pw"));

        @Test
        void 목록은_데이터_서버_필드를_그대로_옮기고_기본값이면_수정시각은_null() throws Exception {
            Mockito.when(visitSeoulMcpClient.listSettings()).thenReturn(objectMapper.readTree("""
                    {"settings":[{"key":"relatedContentJudgePrompt","description":"관련 콘텐츠 판정","value":"기본",
                     "defaultValue":"기본","isOverridden":false,"updatedAt":null}]}"""));

            PromptSettingList settingList = service.listSettings();

            assertThat(settingList.settings()).containsExactly(new PromptSetting(
                    "relatedContentJudgePrompt", "관련 콘텐츠 판정", "기본", "기본", false, null));
        }

        @Test
        void 수정은_관리자_아이디를_바꾼_사람으로_보내고_null_값은_기본값_복귀() throws Exception {
            Mockito.when(visitSeoulMcpClient.updateSetting("placeAreaJudgePrompt", "", "operator", "되돌림"))
                    .thenReturn(objectMapper.readTree("""
                            {"key":"placeAreaJudgePrompt","description":"d","value":"기본","defaultValue":"기본",
                             "isOverridden":false,"updatedAt":null}"""));

            PromptSetting setting = service.updateSetting(
                    "placeAreaJudgePrompt", new PromptSettingUpdateRequest(null, "  되돌림  "));

            assertThat(setting.isOverridden()).isFalse();
            Mockito.verify(visitSeoulMcpClient).updateSetting("placeAreaJudgePrompt", "", "operator", "되돌림");
        }

        @Test
        void 잘못된_키나_너무_긴_값은_데이터_서버를_부르지_않고_400() {
            assertThatThrownBy(() -> service.updateSetting("../x", new PromptSettingUpdateRequest("v", null)))
                    .isInstanceOfSatisfying(SeoulitException.class, exception ->
                            assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
            String longValue = "가".repeat(PromptSettingService.MAXIMUM_VALUE_LENGTH + 1);
            assertThatThrownBy(() -> service.updateSetting(
                    "placeAreaJudgePrompt", new PromptSettingUpdateRequest(longValue, null)))
                    .isInstanceOfSatisfying(SeoulitException.class, exception ->
                            assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
            Mockito.verifyNoInteractions(visitSeoulMcpClient);
        }

        @Test
        void 이력_건수는_1부터_100까지_기본은_20() throws Exception {
            Mockito.when(visitSeoulMcpClient.fetchSettingHistory(Mockito.anyString(), Mockito.anyInt()))
                    .thenReturn(objectMapper.readTree("""
                            {"items":[{"key":"placeAreaJudgePrompt","oldValue":null,"newValue":"새 값",
                             "changedBy":"operator","reason":null,"changedAt":"2026-12-21T01:00:00.000Z"}]}"""));

            PromptSettingHistory history = service.findHistory("placeAreaJudgePrompt", null);
            service.findHistory("placeAreaJudgePrompt", 500);
            service.findHistory("placeAreaJudgePrompt", 0);

            assertThat(history.items()).containsExactly(new PromptSettingChange(
                    "placeAreaJudgePrompt", null, "새 값", "operator", null, "2026-12-21T01:00:00.000Z"));
            Mockito.verify(visitSeoulMcpClient).fetchSettingHistory("placeAreaJudgePrompt", 20);
            Mockito.verify(visitSeoulMcpClient).fetchSettingHistory("placeAreaJudgePrompt", 100);
            Mockito.verify(visitSeoulMcpClient).fetchSettingHistory("placeAreaJudgePrompt", 1);
        }

        @Test
        void 데이터_서버_오류는_인자_오류_400_도구_없음_404_그_밖_502() {
            assertThat(PromptSettingService.toSeoulitException(new McpResponseException(
                    "tool error: INVALID_ARGUMENT: value must be at most 10000 characters", false)))
                    .satisfies(exception -> {
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
                        assertThat(exception.getMessage()).isEqualTo("value must be at most 10000 characters");
                    });
            assertThat(PromptSettingService.toSeoulitException(
                    new McpResponseException("tool error: Unknown tool: list_settings", false)).getErrorCode())
                    .isEqualTo(ErrorCode.NOT_FOUND);
            SeoulitException internalFailure = PromptSettingService.toSeoulitException(
                    new McpResponseException("tool error: INTERNAL: internal error", true));
            assertThat(internalFailure.getErrorCode()).isEqualTo(ErrorCode.DATA_SERVER_FAILED);
            assertThat(internalFailure.getMessage()).doesNotContain("INTERNAL");
            assertThat(PromptSettingService.toSeoulitException(new ResourceAccessException("timeout")).getErrorCode())
                    .isEqualTo(ErrorCode.DATA_SERVER_FAILED);
        }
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
