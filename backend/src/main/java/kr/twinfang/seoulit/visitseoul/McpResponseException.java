package kr.twinfang.seoulit.visitseoul;

/**
 * 데이터 서버 MCP 응답 해석 실패 (형식 오류, 도구 오류)
 */
public class McpResponseException extends RuntimeException {

    // 다시 부르면 달라질 수 있는 실패인지
    private final boolean isRetryable;

    public McpResponseException(String message) {
        this(message, true);
    }

    public McpResponseException(String message, boolean isRetryable) {
        super(message);
        this.isRetryable = isRetryable;
    }

    public McpResponseException(String message, Throwable cause) {
        super(message, cause);
        this.isRetryable = true;
    }

    public boolean isRetryable() {
        return isRetryable;
    }
}
