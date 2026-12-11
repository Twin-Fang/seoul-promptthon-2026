package kr.twinfang.seoulit.llm;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 내부 Claude 호출 4종: 단계별 기본 모델 (#125 벤치마크 기준)
 * 환경변수 LLM_MODEL_{설정 이름}으로 단계별 교체
 */
@Getter
@RequiredArgsConstructor
public enum LlmTask {
    EXTRACTION("EXTRACTION", LlmModelIds.SONNET, false),
    TIMELINE_READING("TIMELINE", LlmModelIds.SONNET, false),
    MATCH_JUDGE("JUDGE", LlmModelIds.SONNET, false),
    REPORT_SUMMARY("REPORT", LlmModelIds.SONNET, false);

    private final String settingName;
    private final String defaultModel;
    private final boolean isThinkingDisabledByDefault;
}
