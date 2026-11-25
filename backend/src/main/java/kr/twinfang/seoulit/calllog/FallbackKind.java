package kr.twinfang.seoulit.calllog;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 대체 동작 6종 > call_log.operation 값, 단계 요약에 붙는 영어 표기 (DEV-SPEC 11.9)
 */
@Getter
@RequiredArgsConstructor
public enum FallbackKind {
    SAVED_RESULT("saved_result", "saved result"),
    SECONDARY_MODEL("secondary_model", "secondary model"),
    RULE_BASED_JUDGE("rule_based_judge", "rule-based fallback"),
    KEYWORD_ONLY_RETRIEVAL("keyword_only_retrieval", "keyword-only retrieval"),
    DEMO_CROWD("demo_crowd", "sample crowd data"),
    TEMPLATE_SUMMARY("template_summary", "template summary");

    private final String operationName;
    private final String detailLabel;
}
