package kr.twinfang.seoulit.common;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * 오류 응답 한 곳 처리: 업무 오류, 형식 오류, 없는 경로, 그 밖
 * 모든 오류 > ApiErrorResponse 한 가지 형태
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(SeoulitException.class)
    public ResponseEntity<ApiErrorResponse> handleSeoulitException(
            SeoulitException exception, HttpServletRequest request) {
        ErrorCode errorCode = exception.getErrorCode();
        log.warn("[api] rejected {} : {} {} ({})",
                errorCode.getHttpStatus().value(),
                request.getMethod(),
                LogTextSanitizer.sanitize(request.getRequestURI()),
                LogTextSanitizer.sanitize(exception.getMessage()));
        return buildResponse(errorCode, exception.getMessage());
    }

    /**
     * 요청 형식 오류 5종 > INVALID_INPUT
     */
    @ExceptionHandler({
        MethodArgumentNotValidException.class,
        HttpMessageNotReadableException.class,
        MissingServletRequestParameterException.class,
        MethodArgumentTypeMismatchException.class,
        HttpMediaTypeNotSupportedException.class,
        HttpRequestMethodNotSupportedException.class
    })
    public ResponseEntity<ApiErrorResponse> handleMalformedRequest(Exception exception, HttpServletRequest request) {
        log.warn("[api] rejected 400 : {} {} ({})",
                request.getMethod(),
                LogTextSanitizer.sanitize(request.getRequestURI()),
                exception.getClass().getSimpleName());
        return buildResponse(ErrorCode.INVALID_INPUT, ErrorCode.INVALID_INPUT.getDefaultMessage());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleMissingResource(NoResourceFoundException exception) {
        return buildResponse(ErrorCode.NOT_FOUND, ErrorCode.NOT_FOUND.getDefaultMessage());
    }

    /**
     * 그 밖 오류: 원인은 로그에만, 응답에는 고정 문구
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpectedException(Exception exception, HttpServletRequest request) {
        log.error("[api] failed 500 : {} {}",
                request.getMethod(), LogTextSanitizer.sanitize(request.getRequestURI()), exception);
        return buildResponse(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDefaultMessage());
    }

    private ResponseEntity<ApiErrorResponse> buildResponse(ErrorCode errorCode, String message) {
        return ResponseEntity.status(errorCode.getHttpStatus()).body(ApiErrorResponse.from(errorCode, message));
    }
}
