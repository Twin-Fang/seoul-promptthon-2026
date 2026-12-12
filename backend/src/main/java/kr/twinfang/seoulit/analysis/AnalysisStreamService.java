package kr.twinfang.seoulit.analysis;

import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.common.ApiErrorResponse;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExecutorConfig;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 실시간 단계 이벤트 전송 (DEV-SPEC 11.4): 같은 파이프라인을 별도 스레드에서 실행하며 step > result 또는 error 전송
 * 클라이언트가 끊겨도 파이프라인은 끝까지 실행·저장 (같은 입력을 다시 넣으면 저장 결과로 바로 응답)
 */
@Slf4j
@Service
public class AnalysisStreamService {

    public static final String EVENT_STEP = "step";
    public static final String EVENT_RESULT = "result";
    public static final String EVENT_ERROR = "error";
    // SSE 연결 유지 한도 (분석 시간 한도보다 넉넉하게, 3분)
    private static final long STREAM_TIMEOUT_MILLISECONDS = 180_000;

    private final AnalysisService analysisService;
    private final ExecutorService analysisStreamExecutor;
    private final AnalysisPlaceNameLocalizer analysisPlaceNameLocalizer;

    public AnalysisStreamService(
            AnalysisService analysisService,
            @Qualifier(ExecutorConfig.ANALYSIS_STREAM_EXECUTOR) ExecutorService analysisStreamExecutor,
            AnalysisPlaceNameLocalizer analysisPlaceNameLocalizer) {
        this.analysisPlaceNameLocalizer = analysisPlaceNameLocalizer;
        this.analysisService = analysisService;
        this.analysisStreamExecutor = analysisStreamExecutor;
    }

    public SseEmitter streamAnalysis(AnalysisRequest analysisRequest, String clientKey) {
        SseEmitter sseEmitter = new SseEmitter(STREAM_TIMEOUT_MILLISECONDS);
        AtomicBoolean isClientConnected = new AtomicBoolean(true);
        sseEmitter.onCompletion(() -> isClientConnected.set(false));
        sseEmitter.onTimeout(() -> isClientConnected.set(false));
        sseEmitter.onError(error -> isClientConnected.set(false));
        analysisStreamExecutor.execute(() -> runAnalysis(analysisRequest, clientKey, sseEmitter, isClientConnected));
        return sseEmitter;
    }

    // 분석 실행 > 마지막 이벤트 1개(result 또는 error) > 연결 종료
    private void runAnalysis(
            AnalysisRequest analysisRequest, String clientKey, SseEmitter sseEmitter,
            AtomicBoolean isClientConnected) {
        try {
            AnalysisResponse analysisResponse = analysisService.analyzeTravelerSubmission(
                    analysisRequest,
                    stepEvent -> sendEvent(sseEmitter, isClientConnected, EVENT_STEP, stepEvent), clientKey);
            sendEvent(sseEmitter, isClientConnected, EVENT_RESULT, analysisPlaceNameLocalizer.localize(analysisResponse));
        } catch (RuntimeException exception) {
            sendEvent(sseEmitter, isClientConnected, EVENT_ERROR, toErrorResponse(exception));
        } finally {
            if (isClientConnected.get()) {
                sseEmitter.complete();
            }
        }
    }

    /**
     * 예외 > error 이벤트 본문 (업무 오류는 그 코드·문구, 그 밖은 INTERNAL_ERROR 고정 문구)
     */
    static ApiErrorResponse toErrorResponse(RuntimeException exception) {
        if (exception instanceof SeoulitException seoulitException) {
            return ApiErrorResponse.from(seoulitException.getErrorCode(), seoulitException.getMessage());
        }
        return ApiErrorResponse.from(ErrorCode.INTERNAL_ERROR, ErrorCode.INTERNAL_ERROR.getDefaultMessage());
    }

    // 전송 실패(클라이언트 끊김)는 이후 전송만 멈추고 분석은 계속
    private void sendEvent(SseEmitter sseEmitter, AtomicBoolean isClientConnected, String eventName, Object eventData) {
        if (!isClientConnected.get()) {
            return;
        }
        try {
            sseEmitter.send(SseEmitter.event().name(eventName).data(eventData, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException exception) {
            isClientConnected.set(false);
            log.info("[analysis stream] client disconnected : analysis continues in background");
        }
    }
}
