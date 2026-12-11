package kr.twinfang.seoulit.llm;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 내부 Claude 호출 4종: 단계별 기본 모델, 프롬프트 캐시 여부 (#125 벤치마크 기준)
 * 환경변수 LLM_MODEL_{설정 이름}으로 단계별 교체
 */
@Getter
@RequiredArgsConstructor
public enum LlmTask {
    EXTRACTION("EXTRACTION", LlmModelIds.SONNET, false),
    TIMELINE_READING("TIMELINE", LlmModelIds.SONNET, true),
    MATCH_JUDGE("JUDGE", LlmModelIds.HAIKU, false),
    REPORT_SUMMARY("REPORT", LlmModelIds.HAIKU, false);

    private final String settingName;
    private final String defaultModel;
    // 같은 시스템 프롬프트를 연달아 보내는 호출만 캐시 (구간 판독)
    private final boolean isSystemPromptCached;
}
