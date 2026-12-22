package kr.twinfang.seoulit.common;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/**
 * 오류 코드 > HTTP 상태, 기본 안내 문구 (DEV-SPEC 6절 표)
 */
@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "The request is invalid."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Sign in to use this feature."),
    ADMIN_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "ADMIN_PASSWORD is not configured on the server."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "The requested resource was not found."),
    RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Try again in a minute."),
    ANALYSIS_LIMIT_REACHED(HttpStatus.TOO_MANY_REQUESTS, "The analysis limit is reached. Try again later."),
    LLM_NOT_CONFIGURED(HttpStatus.SERVICE_UNAVAILABLE, "LLM_API_KEY is not configured on the server."),
    LLM_FAILED(HttpStatus.BAD_GATEWAY, "The language model call failed. Try again or paste the caption."),
    EXTERNAL_KEY_REQUIRED(HttpStatus.BAD_REQUEST, "This feature needs an external API key that is not configured."),
    EXTERNAL_QUOTA_LIMIT(
            HttpStatus.TOO_MANY_REQUESTS, "The external API daily quota is used up. Showing data collected so far."),
    DATA_SERVER_FAILED(HttpStatus.BAD_GATEWAY, "The data server call failed. Try again later."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected server error.");

    private final HttpStatus httpStatus;
    private final String defaultMessage;
}
