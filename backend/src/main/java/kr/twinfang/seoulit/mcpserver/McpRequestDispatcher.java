package kr.twinfang.seoulit.mcpserver;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * MCP JSON-RPC 2.0 요청 분배: initialize, notifications/*, ping, tools/list, tools/call
 * 알림(id 없음)은 응답 없음, 도구 실행 오류는 isError = true인 결과로 돌려줌 (JSON-RPC 오류 아님)
 */
@Slf4j
@Component
public class McpRequestDispatcher {

    public static final String JSON_RPC_VERSION = "2.0";
    // 클라이언트가 버전을 보내지 않았을 때 쓰는 프로토콜 버전
    public static final String DEFAULT_PROTOCOL_VERSION = "2025-03-26";
    public static final String SERVER_NAME = "seoulit";
    public static final String SERVER_VERSION = "0.0.1";
    // JSON-RPC 표준 오류 코드
    public static final int ERROR_INVALID_REQUEST = -32600;
    public static final int ERROR_METHOD_NOT_FOUND = -32601;
    public static final int ERROR_INVALID_PARAMS = -32602;
    // 서버 정의 오류 코드 (JSON-RPC 예약 범위 -32000 ~ -32099): 토큰 없음·틀림
    public static final int ERROR_UNAUTHORIZED = -32001;
    private static final String MESSAGE_UNAUTHORIZED = "Unauthorized. Send Authorization: Bearer <token>.";
    private static final String METHOD_INITIALIZE = "initialize";
    private static final String METHOD_PING = "ping";
    private static final String METHOD_TOOLS_LIST = "tools/list";
    private static final String METHOD_TOOLS_CALL = "tools/call";
    private static final String NOTIFICATION_METHOD_PREFIX = "notifications/";
    private static final String MESSAGE_TOOL_FAILED = "The tool failed unexpectedly.";

    private final List<McpToolHandler> toolHandlers;
    private final ObjectMapper objectMapper;

    public McpRequestDispatcher(List<McpToolHandler> toolHandlers, ObjectMapper objectMapper) {
        this.toolHandlers = toolHandlers;
        this.objectMapper = objectMapper;
    }

    /**
     * 요청 1건 처리 (알림이면 빈 값: 응답 본문 없음)
     */
    public Optional<Map<String, Object>> dispatch(JsonNode rpcRequest) {
        if (rpcRequest == null || !rpcRequest.isObject() || !rpcRequest.path("method").isTextual()) {
            return Optional.of(buildError(null, ERROR_INVALID_REQUEST, "Invalid JSON-RPC request."));
        }
        String method = rpcRequest.path("method").asText();
        JsonNode requestId = rpcRequest.get("id");
        boolean isNotification = requestId == null || requestId.isNull();
        if (isNotification || method.startsWith(NOTIFICATION_METHOD_PREFIX)) {
            return Optional.empty();
        }
        JsonNode params = rpcRequest.path("params");
        return Optional.of(switch (method) {
            case METHOD_INITIALIZE -> buildResult(requestId, buildInitializeResult(params));
            case METHOD_PING -> buildResult(requestId, Map.of());
            case METHOD_TOOLS_LIST -> buildResult(requestId, Map.of("tools", findToolDefinitions()));
            case METHOD_TOOLS_CALL -> callTool(requestId, params);
            default -> buildError(requestId, ERROR_METHOD_NOT_FOUND, "Method not found: " + method);
        });
    }

    /**
     * 토큰 없음·틀림 응답 본문 (요청 id를 읽을 수 있으면 그대로 돌려줌)
     */
    public Map<String, Object> buildUnauthorizedError(JsonNode rpcRequest) {
        JsonNode requestId = rpcRequest != null && rpcRequest.isObject() ? rpcRequest.get("id") : null;
        return buildError(requestId, ERROR_UNAUTHORIZED, MESSAGE_UNAUTHORIZED);
    }

    public List<McpToolDefinition> findToolDefinitions() {
        return toolHandlers.stream().map(McpToolHandler::findDefinition).toList();
    }

    /**
     * 과금되는 도구 호출인지 (속도 제한 대상 판단용)
     */
    public boolean isToolCall(JsonNode rpcRequest) {
        return rpcRequest != null && METHOD_TOOLS_CALL.equals(rpcRequest.path("method").asText());
    }

    private Map<String, Object> buildInitializeResult(JsonNode params) {
        Map<String, Object> initializeResult = new LinkedHashMap<>();
        initializeResult.put("protocolVersion", params.path("protocolVersion").asText(DEFAULT_PROTOCOL_VERSION));
        initializeResult.put("capabilities", Map.of("tools", Map.of("listChanged", false)));
        initializeResult.put("serverInfo", Map.of("name", SERVER_NAME, "version", SERVER_VERSION));
        return initializeResult;
    }

    // 도구 찾기 > 실행 > content[0].text에 JSON 문자열
    private Map<String, Object> callTool(JsonNode requestId, JsonNode params) {
        String toolName = params.path("name").asText("");
        Optional<McpToolHandler> toolHandler = toolHandlers.stream()
                .filter(handler -> handler.findDefinition().name().equals(toolName))
                .findFirst();
        if (toolHandler.isEmpty()) {
            return buildError(requestId, ERROR_INVALID_PARAMS, "Unknown tool: " + toolName);
        }
        try {
            Object toolOutput = toolHandler.get().callTool(params.path("arguments"));
            return buildResult(requestId, buildToolResult(objectMapper.writeValueAsString(toolOutput), false));
        } catch (SeoulitException exception) {
            log.warn("[mcp server] tool rejected : {} ({})",
                    LogTextSanitizer.sanitize(toolName), LogTextSanitizer.sanitize(exception.getMessage()));
            return buildResult(requestId, buildToolResult(
                    exception.getErrorCode().name() + ": " + exception.getMessage(), true));
        } catch (JsonProcessingException | RuntimeException exception) {
            log.error("[mcp server] tool failed : {}", LogTextSanitizer.sanitize(toolName), exception);
            return buildResult(requestId, buildToolResult(MESSAGE_TOOL_FAILED, true));
        }
    }

    private Map<String, Object> buildToolResult(String text, boolean isError) {
        Map<String, Object> toolResult = new LinkedHashMap<>();
        toolResult.put("content", List.of(Map.of("type", "text", "text", text)));
        toolResult.put("isError", isError);
        return toolResult;
    }

    private Map<String, Object> buildResult(JsonNode requestId, Object result) {
        Map<String, Object> rpcResponse = new LinkedHashMap<>();
        rpcResponse.put("jsonrpc", JSON_RPC_VERSION);
        rpcResponse.put("id", requestId);
        rpcResponse.put("result", result);
        return rpcResponse;
    }

    private Map<String, Object> buildError(JsonNode requestId, int errorCode, String errorMessage) {
        Map<String, Object> rpcResponse = new LinkedHashMap<>();
        rpcResponse.put("jsonrpc", JSON_RPC_VERSION);
        rpcResponse.put("id", requestId);
        rpcResponse.put("error", Map.of("code", errorCode, "message", errorMessage));
        return rpcResponse;
    }
}
