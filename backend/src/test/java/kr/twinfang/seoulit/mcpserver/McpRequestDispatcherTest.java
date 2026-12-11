package kr.twinfang.seoulit.mcpserver;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitOperationsProperties;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class McpRequestDispatcherTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final McpToolHandler echoToolHandler = new McpToolHandler() {
        @Override
        public McpToolDefinition findDefinition() {
            return new McpToolDefinition("echo_place", "Echo a place name", Map.of("type", "object"));
        }

        @Override
        public Object callTool(JsonNode toolArguments) {
            if (toolArguments.path("name").asText("").isBlank()) {
                throw new SeoulitException(ErrorCode.INVALID_INPUT, "name is required.");
            }
            return Map.of("place", toolArguments.path("name").asText());
        }
    };
    private final McpRequestDispatcher mcpRequestDispatcher =
            new McpRequestDispatcher(List.of(echoToolHandler), objectMapper);

    @Test
    void answersInitializeWithServerInfoAndToolCapability() throws Exception {
        JsonNode rpcResponse = dispatch("""
                {"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18",
                 "capabilities":{},"clientInfo":{"name":"test","version":"1"}}}""");

        assertThat(rpcResponse.path("id").asInt()).isEqualTo(1);
        assertThat(rpcResponse.path("result").path("protocolVersion").asText()).isEqualTo("2025-06-18");
        assertThat(rpcResponse.path("result").path("capabilities").has("tools")).isTrue();
        assertThat(rpcResponse.path("result").path("serverInfo").path("name").asText()).isEqualTo("seoulit");
    }

    @Test
    void returnsNoBodyForNotifications() throws Exception {
        Optional<Map<String, Object>> rpcResponse = mcpRequestDispatcher.dispatch(
                objectMapper.readTree("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}"));

        assertThat(rpcResponse).isEmpty();
    }

    @Test
    void listsToolsWithInputSchema() throws Exception {
        JsonNode rpcResponse = dispatch("{\"jsonrpc\":\"2.0\",\"id\":\"a\",\"method\":\"tools/list\"}");

        JsonNode firstTool = rpcResponse.path("result").path("tools").path(0);
        assertThat(rpcResponse.path("id").asText()).isEqualTo("a");
        assertThat(firstTool.path("name").asText()).isEqualTo("echo_place");
        assertThat(firstTool.path("inputSchema").path("type").asText()).isEqualTo("object");
    }

    @Test
    void wrapsToolOutputAsJsonTextContent() throws Exception {
        JsonNode rpcResponse = dispatch("""
                {"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"echo_place","arguments":{"name":"경복궁"}}}""");

        JsonNode toolResult = rpcResponse.path("result");
        assertThat(toolResult.path("isError").asBoolean()).isFalse();
        assertThat(toolResult.path("content").path(0).path("type").asText()).isEqualTo("text");
        assertThat(objectMapper.readTree(toolResult.path("content").path(0).path("text").asText()).path("place").asText())
                .isEqualTo("경복궁");
    }

    @Test
    void reportsToolFailureAsErrorResultNotRpcError() throws Exception {
        JsonNode rpcResponse = dispatch("""
                {"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"echo_place","arguments":{}}}""");

        assertThat(rpcResponse.has("error")).isFalse();
        assertThat(rpcResponse.path("result").path("isError").asBoolean()).isTrue();
        assertThat(rpcResponse.path("result").path("content").path(0).path("text").asText())
                .isEqualTo("INVALID_INPUT: name is required.");
    }

    @Test
    void returnsRpcErrorsForUnknownToolUnknownMethodAndInvalidRequest() throws Exception {
        assertThat(dispatch("""
                {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"missing","arguments":{}}}""")
                .path("error").path("code").asInt()).isEqualTo(McpRequestDispatcher.ERROR_INVALID_PARAMS);
        assertThat(dispatch("{\"jsonrpc\":\"2.0\",\"id\":5,\"method\":\"resources/list\"}")
                .path("error").path("code").asInt()).isEqualTo(McpRequestDispatcher.ERROR_METHOD_NOT_FOUND);
        assertThat(dispatch("[1,2]").path("error").path("code").asInt())
                .isEqualTo(McpRequestDispatcher.ERROR_INVALID_REQUEST);
    }

    private JsonNode dispatch(String rpcRequestJson) throws Exception {
        return objectMapper.valueToTree(
                mcpRequestDispatcher.dispatch(objectMapper.readTree(rpcRequestJson)).orElseThrow());
    }

    
    @Nested
    class McpAccessGuardTest {

    @Test
    void staysOpenWhenNoTokenIsConfigured() {
        McpAccessGuard mcpAccessGuard = createGuard("");

        assertThat(mcpAccessGuard.isTokenRequired()).isFalse();
        assertThat(mcpAccessGuard.isAuthorized(null)).isTrue();
    }

    @Test
    void requiresMatchingBearerTokenWhenConfigured() {
        McpAccessGuard mcpAccessGuard = createGuard("secret-token");

        assertThat(mcpAccessGuard.isTokenRequired()).isTrue();
        assertThat(mcpAccessGuard.isAuthorized("Bearer secret-token")).isTrue();
        assertThat(mcpAccessGuard.isAuthorized(null)).isFalse();
        assertThat(mcpAccessGuard.isAuthorized("secret-token")).isFalse();
        assertThat(mcpAccessGuard.isAuthorized("Bearer wrong-token")).isFalse();
        assertThat(mcpAccessGuard.isAuthorized("Basic secret-token")).isFalse();
    }

    private McpAccessGuard createGuard(String token) {
        return new McpAccessGuard(new SeoulitOperationsProperties(
                new SeoulitOperationsProperties.McpServer(token),
                new SeoulitOperationsProperties.Retention(true, 90, 12)));
    }
}
}
