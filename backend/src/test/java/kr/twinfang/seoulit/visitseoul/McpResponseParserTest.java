package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class McpResponseParserTest {

    private final McpResponseParser mcpResponseParser = new McpResponseParser(new ObjectMapper());

    @Test
    void readsResultsFromServerSentEventBody() {
        String responseBody = """
                event: message
                data: {"result":{"content":[{"type":"text","text":"{\\"results\\":[{\\"id\\":\\"ENP031927\\",\\"title\\":\\"Gamkkotdang\\"}],\\"status\\":\\"ok\\"}"}],"isError":false},"jsonrpc":"2.0","id":1}

                """;

        JsonNode results = mcpResponseParser.parseToolResults(responseBody);

        assertThat(results.isArray()).isTrue();
        assertThat(results.get(0).path("id").asText()).isEqualTo("ENP031927");
    }

    @Test
    void returnsNullForEmptyStatus() {
        String responseBody =
                "data: {\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"{\\\"results\\\":[],\\\"status\\\":\\\"empty\\\"}\"}],\"isError\":false},\"jsonrpc\":\"2.0\",\"id\":1}";

        assertThat(mcpResponseParser.parseToolResults(responseBody)).isNull();
    }

    @Test
    void readsPlainJsonBodyWithoutServerSentEventPrefix() {
        String responseBody =
                "{\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"{\\\"results\\\":{\\\"baseId\\\":\\\"031927\\\"},\\\"status\\\":\\\"ok\\\"}\"}]},\"jsonrpc\":\"2.0\",\"id\":1}";

        assertThat(mcpResponseParser.parseToolResults(responseBody).path("baseId").asText()).isEqualTo("031927");
    }

    @Test
    void throwsForToolErrorAndRpcError() {
        String toolErrorBody =
                "data: {\"result\":{\"content\":[{\"type\":\"text\",\"text\":\"MCP error -32602: Input validation error\"}],\"isError\":true},\"jsonrpc\":\"2.0\",\"id\":1}";
        String rpcErrorBody = "data: {\"error\":{\"code\":-32601,\"message\":\"Method not found\"},\"jsonrpc\":\"2.0\",\"id\":1}";

        assertThatThrownBy(() -> mcpResponseParser.parseToolResults(toolErrorBody))
                .isInstanceOf(McpResponseException.class)
                .hasMessageContaining("tool error");
        assertThatThrownBy(() -> mcpResponseParser.parseToolResults(rpcErrorBody))
                .isInstanceOf(McpResponseException.class)
                .hasMessageContaining("Method not found");
    }

    @Test
    void throwsForBlankOrBrokenBody() {
        assertThatThrownBy(() -> mcpResponseParser.parseToolResults(" ")).isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseToolResults("event: message\n"))
                .isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseToolResults("data: {broken"))
                .isInstanceOf(McpResponseException.class);
    }
}
