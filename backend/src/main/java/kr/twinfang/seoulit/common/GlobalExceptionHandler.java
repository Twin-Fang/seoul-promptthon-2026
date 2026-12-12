package kr.twinfang.seoulit.common;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.Locale;
import lombok.extern.slf4j.Slf4j;
import org.apache.catalina.connector.ClientAbortException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * 오류 응답 한 곳 처리: 업무 오류, 형식 오류, 없는 경로, 그 밖
 * 모든 오류 > ApiErrorResponse 한 가지 형태
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 클라이언트가 먼저 끊었을 때 IOException 메시지에 들어 있는 문구 (소문자 비교)
    private static final String[] CLIENT_DISCONNECT_MESSAGES = {"broken pipe", "connection reset"};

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
     * 클라이언트 연결 끊김: DEBUG 로그만, 응답은 쓰지 않음 (끊긴 연결에 오류 본문을 다시 쓰면 같은 예외가 또 남)
     */
    @ExceptionHandler({AsyncRequestNotUsableException.class, ClientAbortException.class})
    public ResponseEntity<ApiErrorResponse> handleClientDisconnect(Exception exception, HttpServletRequest request) {
        logClientDisconnect(exception, request);
        return null;
    }

    /**
     * 그 밖 오류: 원인은 로그에만, 응답에는 고정 문구 (원인 사슬에 연결 끊김이 있으면 끊김으로 처리)
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpectedException(Exception exception, HttpServletRequest request) {
        if (isClientDisconnect(exception)) {
            logClientDisconnect(exception, request);
            return null;
        }
        log.error("[api] failed 500 : {} {}",
                request.getMethod(), LogTextSanitizer.sanitize(request.getRequestURI()), exception);
        return buildResponse(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDefaultMessage());
    }

    private void logClientDisconnect(Exception exception, HttpServletRequest request) {
        log.debug("[api] client disconnected : {} {} ({})",
                request.getMethod(), LogTextSanitizer.sanitize(request.getRequestURI()),
                exception.getClass().getSimpleName());
    }

    /**
     * 연결 끊김 판정: 원인 사슬에 끊김 전용 예외, 또는 Broken pipe·Connection reset 메시지의 IOException
     */
    static boolean isClientDisconnect(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause() == cause ? null : cause.getCause()) {
            if (cause instanceof AsyncRequestNotUsableException || cause instanceof ClientAbortException) {
                return true;
            }
            if (cause instanceof IOException && hasClientDisconnectMessage(cause.getMessage())) {
                return true;
            }
        }
        return false;
    }

    private static boolean hasClientDisconnectMessage(String message) {
        if (message == null) {
            return false;
        }
        String lowerCaseMessage = message.toLowerCase(Locale.ROOT);
        for (String disconnectMessage : CLIENT_DISCONNECT_MESSAGES) {
            if (lowerCaseMessage.contains(disconnectMessage)) {
                return true;
            }
        }
        return false;
    }

    private ResponseEntity<ApiErrorResponse> buildResponse(ErrorCode errorCode, String message) {
        return ResponseEntity.status(errorCode.getHttpStatus()).body(ApiErrorResponse.from(errorCode, message));
    }
}
