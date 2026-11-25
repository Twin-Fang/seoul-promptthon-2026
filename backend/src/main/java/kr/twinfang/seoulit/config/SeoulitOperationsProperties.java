package kr.twinfang.seoulit.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 운영 설정 묶음 (DEV-SPEC 12절): MCP 서버 토큰, 보존 기간
 * application.yml `seoulit.*` > 환경변수(.env)에서 주입
 */
@ConfigurationProperties(prefix = "seoulit")
public record SeoulitOperationsProperties(McpServer mcpServer, Retention retention) {

    /**
     * /mcp 접근 토큰 (비우면 인증 없이 열림)
     */
    public record McpServer(String token) {

        public boolean isTokenRequired() {
            return token != null && !token.isBlank();
        }
    }

    /**
     * 보존 기간: 분석(+장소 언급·호출 기록) 일수, 분석이 남지 않은 영상 개월 수, 정리 작업 사용 여부
     */
    public record Retention(boolean isEnabled, int analysisRetentionDays, int orphanVideoRetentionMonths) {
    }
}
