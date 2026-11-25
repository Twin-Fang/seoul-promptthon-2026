package kr.twinfang.seoulit.mcpserver;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * 엔진을 MCP 서버로 내놓기 (DEV-SPEC 11.7): POST /mcp JSON-RPC 2.0, 도구 목록 안내 API
 * MCP_SERVER_TOKEN이 있으면 Bearer 토큰 필수(없으면 401 JSON-RPC 오류), 응답은 application/json (알림은 202 본문 없음), tools/call은 분석 API와 같은 분당 5회 제한
 */
@RestController
@RequiredArgsConstructor
public class McpServerController {

    public static final String MCP_ENDPOINT_PATH = "/mcp";

    private final McpRequestDispatcher mcpRequestDispatcher;
    private final RequestRateLimiter requestRateLimiter;
    private final McpAccessGuard mcpAccessGuard;

    @PostMapping(value = MCP_ENDPOINT_PATH, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> handleRpcRequest(
            @RequestBody JsonNode rpcRequest, HttpServletRequest request) {
        if (!mcpAccessGuard.isAuthorized(request.getHeader(HttpHeaders.AUTHORIZATION))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .header(HttpHeaders.WWW_AUTHENTICATE, "Bearer")
                    .body(mcpRequestDispatcher.buildUnauthorizedError(rpcRequest));
        }
        if (mcpRequestDispatcher.isToolCall(rpcRequest)) {
            requestRateLimiter.checkRequestAllowed(request);
        }
        return mcpRequestDispatcher.dispatch(rpcRequest)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.accepted().build());
    }

    /**
     * 대시보드 안내용: MCP 주소와 도구 정의
     */
    @GetMapping("/api/dashboard/mcp-info")
    public McpInfoResponse findMcpInfo() {
        return new McpInfoResponse(
                MCP_ENDPOINT_PATH, mcpRequestDispatcher.findToolDefinitions(), mcpAccessGuard.isTokenRequired());
    }

    /**
     * isTokenRequired: 호출에 Bearer 토큰이 필요한지 (토큰 값은 응답에 없음)
     */
    public record McpInfoResponse(String endpointPath, List<McpToolDefinition> tools, boolean isTokenRequired) {
    }
}
