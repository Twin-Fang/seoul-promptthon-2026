package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

/**
 * 재단 MCP 응답 해석: SSE 본문 > JSON-RPC 봉투 > content[0].text(JSON 문자열) > 도구 결과
 * 도구 결과 형태: { results, status: ok|empty, message }
 */
@Component
public class McpResponseParser {

    private static final String SSE_DATA_PREFIX = "data:";
    // status 값: ok 결과 있음, empty 0건
    private static final String STATUS_EMPTY = "empty";

    private final ObjectMapper objectMapper;

    public McpResponseParser(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /**
     * 응답 본문 > 도구 결과의 results 노드 (0건이면 null)
     */
    public JsonNode parseToolResults(String responseBody) {
        JsonNode rpcEnvelope = parseRpcEnvelope(responseBody);
        if (rpcEnvelope.has("error")) {
            throw new McpResponseException("rpc error: " + rpcEnvelope.path("error").path("message").asText());
        }
        JsonNode toolResult = rpcEnvelope.path("result");
        String toolText = toolResult.path("content").path(0).path("text").asText("");
        if (toolResult.path("isError").asBoolean(false)) {
            throw new McpResponseException("tool error: " + toolText);
        }
        JsonNode toolPayload = parseJson(toolText, "tool text is not json");
        JsonNode results = toolPayload.path("results");
        boolean isEmptyResult = STATUS_EMPTY.equals(toolPayload.path("status").asText())
                || results.isMissingNode()
                || results.isNull();
        return isEmptyResult ? null : results;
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
