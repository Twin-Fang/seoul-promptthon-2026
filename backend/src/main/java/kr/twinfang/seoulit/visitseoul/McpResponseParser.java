package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

/**
 * 데이터 서버 MCP 응답 해석: JSON(또는 SSE) 본문 > JSON-RPC 봉투 > result.structuredContent
 * 도구 오류 문구: "Error executing tool {도구}: {코드}: {설명}"
 */
@Component
public class McpResponseParser {

    private static final String SSE_DATA_PREFIX = "data:";
    // 재시도 가능한 오류 코드 (NOT_FOUND, INVALID_ARGUMENT, 코드 없는 인자 검증 실패는 재시도 안 함)
    private static final String RETRYABLE_ERROR_CODE = "INTERNAL:";

    private final ObjectMapper objectMapper;

    public McpResponseParser(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /**
     * 응답 본문 > 도구 결과 객체
     */
    public JsonNode parseStructuredContent(String responseBody) {
        JsonNode rpcEnvelope = parseRpcEnvelope(responseBody);
        if (rpcEnvelope.has("error")) {
            throw new McpResponseException("rpc error: " + rpcEnvelope.path("error").path("message").asText());
        }
        JsonNode toolResult = rpcEnvelope.path("result");
        if (toolResult.path("isError").asBoolean(false)) {
            String errorText = toolResult.path("content").path(0).path("text").asText("");
            throw new McpResponseException("tool error: " + errorText, errorText.contains(RETRYABLE_ERROR_CODE));
        }
        JsonNode structuredContent = toolResult.path("structuredContent");
        if (!structuredContent.isObject()) {
            throw new McpResponseException("no structured content");
        }
        return structuredContent;
    }

    // SSE면 마지막 data 줄, 아니면 본문 전체를 JSON-RPC 봉투로 읽음
    private JsonNode parseRpcEnvelope(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            throw new McpResponseException("empty response body");
        }
        String envelopeText = responseBody.strip();
        if (!envelopeText.startsWith("{")) {
            envelopeText = responseBody.lines()
                    .filter(line -> line.startsWith(SSE_DATA_PREFIX))
                    .map(line -> line.substring(SSE_DATA_PREFIX.length()).strip())
                    .filter(dataText -> !dataText.isEmpty())
                    .reduce((earlierData, laterData) -> laterData)
                    .orElseThrow(() -> new McpResponseException("no sse data line"));
        }
        return parseJson(envelopeText, "rpc envelope is not json");
    }

    private JsonNode parseJson(String jsonText, String failureReason) {
        try {
            return objectMapper.readTree(jsonText);
        } catch (JsonProcessingException exception) {
            throw new McpResponseException(failureReason, exception);
        }
    }
}
