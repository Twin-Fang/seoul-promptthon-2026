package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class McpResponseParserTest {

    private final McpResponseParser mcpResponseParser = new McpResponseParser(new ObjectMapper());

    @Test
    void readsStructuredContent() {
        String responseBody = """
                {"jsonrpc":"2.0","id":1,"result":{"structuredContent":{"status":"official","places":[{"id":"tour-132183"}]},"isError":false}}
                """;

        JsonNode content = mcpResponseParser.parseStructuredContent(responseBody);

        assertThat(content.path("places").get(0).path("id").asText()).isEqualTo("tour-132183");
    }

    // 다시 불러도 같은 결과인 오류는 재시도하지 않음
    @Test
    void marksNotFoundAsNotRetryable() {
        String responseBody = """
                {"result":{"content":[{"type":"text","text":"Error executing tool get_place: NOT_FOUND: no place"}],"isError":true}}
                """;

        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(responseBody))
                .isInstanceOfSatisfying(McpResponseException.class, exception ->
                        assertThat(exception.isRetryable()).isFalse());
    }

    @Test
    void marksInternalToolErrorAndRpcErrorAsRetryable() {
        String toolErrorBody = """
                {"result":{"content":[{"type":"text","text":"Error executing tool get_place: INTERNAL: boom"}],"isError":true}}
                """;
        String rpcErrorBody = "{\"error\":{\"code\":-32601,\"message\":\"Method not found\"}}";

        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(toolErrorBody))
                .isInstanceOfSatisfying(McpResponseException.class, exception ->
                        assertThat(exception.isRetryable()).isTrue());
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(rpcErrorBody))
                .hasMessageContaining("Method not found");
    }

    @Test
    void throwsForBlankOrBrokenBody() {
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(" "))
                .isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent("{broken"))
                .isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent("{\"result\":{}}"))
                .isInstanceOf(McpResponseException.class);
    }
}
