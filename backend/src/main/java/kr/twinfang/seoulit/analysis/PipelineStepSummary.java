package kr.twinfang.seoulit.analysis;

/**
 * 처리 과정 1행: 단계별 소요 시간, 외부 호출 수, 결과 건수, 토큰 수(LLM 단계만)
 */
public record PipelineStepSummary(
        String step,
        String label,
        long durationMilliseconds,
        int callCount,
        int resultCount,
        Integer inputTokens,
        Integer outputTokens,
        boolean isSuccess) {
}
