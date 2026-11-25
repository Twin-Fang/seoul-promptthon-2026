package kr.twinfang.seoulit.mcpserver;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import kr.twinfang.seoulit.config.SeoulitOperationsProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * /mcp 접근 확인: MCP_SERVER_TOKEN이 있으면 Authorization: Bearer 필수, 없으면 열림
 */
@Component
@RequiredArgsConstructor
public class McpAccessGuard {

    private static final String BEARER_PREFIX = "Bearer ";

    private final SeoulitOperationsProperties operationsProperties;

    public boolean isTokenRequired() {
        return operationsProperties.mcpServer().isTokenRequired();
    }

    /**
     * Authorization 헤더 값 <-> 설정 토큰 (걸리는 시간이 일정한 비교, 토큰 미설정이면 항상 통과)
     */
    public boolean isAuthorized(String authorizationHeader) {
        if (!isTokenRequired()) {
            return true;
        }
        if (authorizationHeader == null || !authorizationHeader.startsWith(BEARER_PREFIX)) {
            return false;
        }
        String presentedToken = authorizationHeader.substring(BEARER_PREFIX.length()).strip();
        return MessageDigest.isEqual(
                presentedToken.getBytes(StandardCharsets.UTF_8),
                operationsProperties.mcpServer().token().strip().getBytes(StandardCharsets.UTF_8));
    }
}
