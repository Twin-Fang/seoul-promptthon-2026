package kr.twinfang.seoulit.admin;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSetting;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingChange;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingHistory;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingList;
import kr.twinfang.seoulit.admin.PromptSettingResponses.PromptSettingUpdateRequest;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.McpResponseException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

/**
 * AI 판정 프롬프트 관리: 데이터 서버 설정 도구(list_settings, update_setting, get_setting_history) 중계
 * 값과 이력은 데이터 서버가 저장 (앱 DB에 두지 않음), 데이터 서버 토큰은 백엔드에만 있음
 */
@Service
@RequiredArgsConstructor
public class PromptSettingService {

    // 데이터 서버 계약: 값 10,000자, 이유 500자, 이력 기본 20건·최대 100건
    static final int MAXIMUM_VALUE_LENGTH = 10_000;
    static final int MAXIMUM_REASON_LENGTH = 500;
    static final int DEFAULT_HISTORY_LIMIT = 20;
    static final int MAXIMUM_HISTORY_LIMIT = 100;
    // 설정 키: 영문·숫자 (relatedContentJudgePrompt 등)
    private static final Pattern SETTING_KEY_PATTERN = Pattern.compile("[A-Za-z][A-Za-z0-9]{0,63}");
    // 데이터 서버 도구 오류 문구의 코드
    private static final String INVALID_ARGUMENT_CODE = "INVALID_ARGUMENT:";
    private static final String UNKNOWN_TOOL_TEXT = "unknown tool";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AdminProperties adminProperties;

    public PromptSettingList listSettings() {
        JsonNode content = callDataServer(visitSeoulMcpClient::listSettings);
        List<PromptSetting> settings = new ArrayList<>();
        content.path("settings").forEach(settingNode -> settings.add(toPromptSetting(settingNode)));
        return new PromptSettingList(settings);
    }

    /**
     * 값 수정 (비우거나 공백만이면 기본값 복귀), 바꾼 사람은 관리자 아이디
     */
    public PromptSetting updateSetting(String key, PromptSettingUpdateRequest updateRequest) {
        String validKey = requireValidKey(key);
        String value = updateRequest == null || updateRequest.value() == null ? "" : updateRequest.value();
        if (value.length() > MAXIMUM_VALUE_LENGTH) {
            throw new SeoulitException(
                    ErrorCode.INVALID_INPUT, "value must be at most " + MAXIMUM_VALUE_LENGTH + " characters.");
        }
        String reason = updateRequest == null ? null : truncate(updateRequest.reason(), MAXIMUM_REASON_LENGTH);
        JsonNode content = callDataServer(
                () -> visitSeoulMcpClient.updateSetting(validKey, value, adminProperties.username(), reason));
        return toPromptSetting(content);
    }

    public PromptSettingHistory findHistory(String key, Integer limit) {
        String validKey = requireValidKey(key);
        int validLimit = limit == null ? DEFAULT_HISTORY_LIMIT : Math.min(Math.max(limit, 1), MAXIMUM_HISTORY_LIMIT);
        JsonNode content = callDataServer(() -> visitSeoulMcpClient.fetchSettingHistory(validKey, validLimit));
        List<PromptSettingChange> items = new ArrayList<>();
        content.path("items").forEach(itemNode -> items.add(toPromptSettingChange(itemNode)));
        return new PromptSettingHistory(items);
    }

    /**
     * 데이터 서버 실패 > 화면 오류: 인자 오류 400(데이터 서버 문구), 도구 없음 404(배포 전), 그 밖 502
     */
    static SeoulitException toSeoulitException(RuntimeException exception) {
        String message = exception.getMessage() == null ? "" : exception.getMessage();
        int codeIndex = message.indexOf(INVALID_ARGUMENT_CODE);
        if (exception instanceof McpResponseException && codeIndex >= 0) {
            String reason = message.substring(codeIndex + INVALID_ARGUMENT_CODE.length()).strip();
            return new SeoulitException(ErrorCode.INVALID_INPUT, reason.isEmpty() ? "The request is invalid." : reason);
        }
        if (exception instanceof McpResponseException && message.toLowerCase().contains(UNKNOWN_TOOL_TEXT)) {
            return new SeoulitException(ErrorCode.NOT_FOUND, "The data server does not offer prompt settings yet.");
        }
        return new SeoulitException(ErrorCode.DATA_SERVER_FAILED, ErrorCode.DATA_SERVER_FAILED.getDefaultMessage(),
                exception);
    }

    static PromptSetting toPromptSetting(JsonNode settingNode) {
        return new PromptSetting(
                settingNode.path("key").asText(""),
                settingNode.path("description").asText(""),
                settingNode.path("value").asText(""),
                settingNode.path("defaultValue").asText(""),
                settingNode.path("isOverridden").asBoolean(false),
                readNullableText(settingNode, "updatedAt"));
    }

    static PromptSettingChange toPromptSettingChange(JsonNode itemNode) {
        return new PromptSettingChange(
                itemNode.path("key").asText(""),
                readNullableText(itemNode, "oldValue"),
                readNullableText(itemNode, "newValue"),
                itemNode.path("changedBy").asText(""),
                readNullableText(itemNode, "reason"),
                itemNode.path("changedAt").asText(""));
    }

    private JsonNode callDataServer(DataServerCall dataServerCall) {
        try {
            return dataServerCall.call();
        } catch (RestClientException | McpResponseException exception) {
            throw toSeoulitException(exception);
        }
    }

    private static String requireValidKey(String key) {
        if (key == null || !SETTING_KEY_PATTERN.matcher(key).matches()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "key is invalid.");
        }
        return key;
    }

    private static String readNullableText(JsonNode node, String fieldName) {
        JsonNode valueNode = node.path(fieldName);
        return valueNode.isTextual() ? valueNode.asText() : null;
    }

    private static String truncate(String text, int maximumLength) {
        if (text == null || text.isBlank()) {
            return null;
        }
        String stripped = text.strip();
        return stripped.length() <= maximumLength ? stripped : stripped.substring(0, maximumLength);
    }

    @FunctionalInterface
    private interface DataServerCall {
        JsonNode call();
    }
}
