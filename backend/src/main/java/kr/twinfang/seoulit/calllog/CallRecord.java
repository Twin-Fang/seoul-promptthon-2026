package kr.twinfang.seoulit.calllog;

import java.time.Instant;

/**
 * 외부 호출 1건의 측정값 (저장 전 형태)
 * 토큰 수는 LLM 호출에만 있고 나머지는 null
 */
public record CallRecord(
        PipelineStep pipelineStep,
        CallTarget target,
        String operation,
        int durationMilliseconds,
        int resultCount,
        Integer inputTokens,
        Integer outputTokens,
        boolean isSuccess,
        String errorMessage,
        Instant createdAt) {

    public static CallRecord createSucceeded(
            PipelineStep pipelineStep, CallTarget target, String operation, long durationMilliseconds, int resultCount) {
        return new CallRecord(
                pipelineStep, target, operation, (int) durationMilliseconds, resultCount, null, null, true, null,
                Instant.now());
    }

    public static CallRecord createSucceededWithTokens(
            PipelineStep pipelineStep,
            String operation,
            long durationMilliseconds,
            int resultCount,
            long inputTokens,
            long outputTokens) {
        return new CallRecord(
                pipelineStep, CallTarget.LLM, operation, (int) durationMilliseconds, resultCount,
                (int) inputTokens, (int) outputTokens, true, null, Instant.now());
    }

    /**
     * 대체 동작 1건 기록 (operation: FallbackKind 값, errorMessage 칸에 사유)
     */
    public static CallRecord createFallback(PipelineStep pipelineStep, FallbackKind fallbackKind, String reason) {
        return new CallRecord(
                pipelineStep, CallTarget.FALLBACK, fallbackKind.getOperationName(), 0, 0, null, null, true, reason,
                Instant.now());
    }

    public boolean isFallback() {
        return target == CallTarget.FALLBACK;
    }

    public static CallRecord createFailed(
            PipelineStep pipelineStep, CallTarget target, String operation, long durationMilliseconds,
            String errorMessage) {
        return new CallRecord(
                pipelineStep, target, operation, (int) durationMilliseconds, 0, null, null, false, errorMessage,
                Instant.now());
    }
}
