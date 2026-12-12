package kr.twinfang.seoulit.llm;

import com.anthropic.models.messages.OutputConfig;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 내부 Claude 호출 6종: 단계별 기본 모델, effort, 프롬프트 캐시 여부 (#125, #141 벤치마크 기준)
 * 환경변수 LLM_MODEL_{설정 이름}으로 단계별 교체
 */
@Getter
@RequiredArgsConstructor
public enum LlmTask {
    EXTRACTION("EXTRACTION", LlmModelIds.HAIKU, OutputConfig.Effort.MEDIUM, false),
    TIMELINE_READING("TIMELINE", LlmModelIds.SONNET, OutputConfig.Effort.LOW, true),
    MATCH_JUDGE("JUDGE", LlmModelIds.HAIKU, OutputConfig.Effort.LOW, false),
    REPORT_SUMMARY("REPORT", LlmModelIds.HAIKU, OutputConfig.Effort.LOW, false),
    NOW_GUIDE("NOW_GUIDE", LlmModelIds.HAIKU, OutputConfig.Effort.LOW, false),
    PLACE_TRANSLATION("PLACE_TRANSLATION", LlmModelIds.HAIKU, OutputConfig.Effort.LOW, false);

    private final String settingName;
    private final String defaultModel;
    // Haiku로 부를 때의 effort (다른 모델은 항상 low)
    private final OutputConfig.Effort haikuEffort;
    // 같은 시스템 프롬프트를 연달아 보내는 호출만 캐시 (구간 판독)
    private final boolean isSystemPromptCached;
}
