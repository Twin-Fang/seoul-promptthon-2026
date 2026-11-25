package kr.twinfang.seoulit.common;

/**
 * 오류 응답 공통 형태: { code, message }
 */
public record ApiErrorResponse(String code, String message) {

    public static ApiErrorResponse from(ErrorCode errorCode, String message) {
        return new ApiErrorResponse(errorCode.name(), message);
    }
}
