package kr.twinfang.seoulit.mcpserver;

import static org.assertj.core.api.Assertions.assertThat;

import kr.twinfang.seoulit.config.SeoulitOperationsProperties;
import org.junit.jupiter.api.Test;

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
