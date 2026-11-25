package kr.twinfang.seoulit.analysis;

/**
 * 처리 과정 1행: 단계별 소요 시간, 외부 호출 수, 결과 건수, 토큰 수(LLM 단계만), 요약(detail, 영어)
 * detail: 결과 요약 + 실행된 대체 동작 표기 (예: "...; fallback: rule-based fallback (llm judge failed)")
 */
public record PipelineStepSummary(
        String step,
        String label,
        long durationMilliseconds,
        int callCount,
        int resultCount,
        Integer inputTokens,
        Integer outputTokens,
        boolean isSuccess,
        String detail) {
}
