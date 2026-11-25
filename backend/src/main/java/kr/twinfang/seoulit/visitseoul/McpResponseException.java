package kr.twinfang.seoulit.visitseoul;

/**
 * 재단 MCP 응답 해석 실패 (형식 오류, 도구 오류)
 */
public class McpResponseException extends RuntimeException {

    public McpResponseException(String message) {
        super(message);
    }

    public McpResponseException(String message, Throwable cause) {
        super(message, cause);
    }
}
