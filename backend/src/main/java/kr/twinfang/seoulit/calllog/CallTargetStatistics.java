package kr.twinfang.seoulit.calllog;

/**
 * 호출 대상 1종의 누적 통계 (inputTokens·outputTokens: LLM이 아닌 대상은 null)
 */
public record CallTargetStatistics(
        CallTarget target,
        long callCount,
        Double averageDurationMilliseconds,
        long failureCount,
        Long inputTokens,
        Long outputTokens) {
}
