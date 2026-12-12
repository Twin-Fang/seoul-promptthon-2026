package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.admin.AdminSessionTokenService;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * 할 일 처리 API: 인증, 입력 검사(사유 누락 등), 등록 > 중복 거부 > 되돌리기 > 다시 등록, 목록 제외 대상
 */
@SpringBootTest(properties = {
    "seoulit.admin.password=test-only-password",
    "seoulit.database.url=jdbc:h2:mem:operator-todo-resolution;DB_CLOSE_DELAY=-1",
    "seoulit.database.username=sa",
    "seoulit.database.password=",
    "seoulit.seoul-open-api.key=",
    // 데이터를 바꿔 가며 확인하므로 저장본 캐시는 끔
    "seoulit.operator.snapshot-cache-enabled=false"
})
@AutoConfigureMockMvc
class OperatorTodoResolutionTest {

    private static final String RESOLUTIONS_PATH = "/api/admin/operator/todos/resolutions";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AdminSessionTokenService adminSessionTokenService;
    @Autowired private OperatorTodoResolutionRepository operatorTodoResolutionRepository;
    @Autowired private OperatorTodoResolutionService operatorTodoResolutionService;

    @MockitoBean private VisitSeoulMcpClient visitSeoulMcpClient;

    @BeforeEach
    void clearResolutions() {
        operatorTodoResolutionRepository.deleteAll();
    }

    @Test
    void rejectsRequestsWithoutAdminToken() throws Exception {
        mockMvc.perform(get(RESOLUTIONS_PATH)).andExpect(status().isUnauthorized());
        mockMvc.perform(post(RESOLUTIONS_PATH).contentType(MediaType.APPLICATION_JSON).content(body("a", "verify", "done", "x")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete(RESOLUTIONS_PATH + "/1")).andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsMissingReasonAndUnknownCodes() throws Exception {
        for (String invalidBody : new String[] {
            body("place-a", "verify", "done", ""),
            body("place-a", "verify", "done", "   "),
            body("place-a", "nope", "done", "사유"),
            body("place-a", "verify", "nope", "사유"),
            body("", "verify", "done", "사유"),
        }) {
            mockMvc.perform(asAdmin(post(RESOLUTIONS_PATH)).contentType(MediaType.APPLICATION_JSON).content(invalidBody))
                    .andExpect(status().isBadRequest());
        }
        assertThat(operatorTodoResolutionRepository.count()).isZero();
    }

    @Test
    void resolvesRejectsDuplicateRevertsAndResolvesAgain() throws Exception {
        long resolutionId = resolveAndReadId("place-a", "verify", "falsePositive", "다른 가게");

        // 처리 중에는 목록 제외 대상, 같은 항목 중복 처리는 거부
        assertThat(operatorTodoResolutionService.findResolvedPlaceKeysByListKind())
                .containsEntry(TodoListKind.VERIFY, Set.of("place-a"));
        mockMvc.perform(asAdmin(post(RESOLUTIONS_PATH)).contentType(MediaType.APPLICATION_JSON)
                        .content(body("place-a", "verify", "done", "다시")))
                .andExpect(status().isBadRequest());
        // 같은 장소라도 다른 목록은 별개
        resolveAndReadId("place-a", "translate", "exception", "번역 안 함");

        mockMvc.perform(asAdmin(delete(RESOLUTIONS_PATH + "/" + resolutionId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isReverted").value(true));
        Map<TodoListKind, Set<String>> afterRevert = operatorTodoResolutionService.findResolvedPlaceKeysByListKind();
        assertThat(afterRevert).doesNotContainKey(TodoListKind.VERIFY);
        assertThat(afterRevert).containsKey(TodoListKind.TRANSLATE);

        // 되돌린 기록은 내역에 남고, 되돌리기는 한 번만, 다시 처리 가능
        mockMvc.perform(asAdmin(delete(RESOLUTIONS_PATH + "/" + resolutionId))).andExpect(status().isBadRequest());
        mockMvc.perform(asAdmin(delete(RESOLUTIONS_PATH + "/999999"))).andExpect(status().isNotFound());
        resolveAndReadId("place-a", "verify", "done", "처리함");
        mockMvc.perform(asAdmin(get(RESOLUTIONS_PATH)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resolutions.length()").value(3))
                .andExpect(jsonPath("$.resolutions[0].reason").value("처리함"))
                .andExpect(jsonPath("$.resolutions[2].isReverted").value(true));
    }

    // 브라우저는 프록시를 거쳐도 Origin 헤더를 붙여 보냄: 되돌리기(DELETE)가 CORS 검사에서 막히지 않아야 함 (#433)
    @Test
    void revertsResolutionWhenRequestCarriesAllowedOrigin() throws Exception {
        long resolutionId = resolveAndReadId("place-cors", "verify", "done", "처리함");
        mockMvc.perform(asAdmin(delete(RESOLUTIONS_PATH + "/" + resolutionId))
                        .header(HttpHeaders.ORIGIN, "http://localhost:3000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isReverted").value(true));
    }

    private long resolveAndReadId(String placeKey, String listKind, String resolutionType, String reason) throws Exception {
        String responseBody = mockMvc.perform(asAdmin(post(RESOLUTIONS_PATH)).contentType(MediaType.APPLICATION_JSON)
                        .content(body(placeKey, listKind, resolutionType, reason)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode response = objectMapper.readTree(responseBody);
        return response.get("id").asLong();
    }

    private static String body(String placeKey, String listKind, String resolutionType, String reason) {
        return """
                {"placeKey":"%s","displayName":"가게","listKind":"%s","resolutionType":"%s","reason":"%s"}
                """.formatted(placeKey, listKind, resolutionType, reason);
    }

    private MockHttpServletRequestBuilder asAdmin(MockHttpServletRequestBuilder request) {
        return request.header(
                HttpHeaders.AUTHORIZATION, "Bearer " + adminSessionTokenService.issueSession().token());
    }
}
