package kr.twinfang.seoulit.calllog;

/**
 * 외부 호출 대상 5종 + FALLBACK(대체 동작이 실행된 기록, 외부 호출 아님)
 */
public enum CallTarget {
    YOUTUBE,
    LLM,
    VISIT_SEOUL_MCP,
    CITYDATA,
    EMBEDDING,
    FALLBACK
}
