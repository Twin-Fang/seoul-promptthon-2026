package kr.twinfang.seoulit.common;

import lombok.Getter;

/**
 * 업무 오류: 오류 코드와 사용자에게 보일 문구
 */
@Getter
public class SeoulitException extends RuntimeException {

    private final ErrorCode errorCode;

    public SeoulitException(ErrorCode errorCode) {
        this(errorCode, errorCode.getDefaultMessage());
    }

    public SeoulitException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public SeoulitException(ErrorCode errorCode, String message, Throwable cause) {
        super(message, cause);
        this.errorCode = errorCode;
    }
}
