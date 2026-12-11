package kr.twinfang.seoulit.llm;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * 단계별 모델 선택: 환경변수(.env 포함) > 단계 기본값
 * 예전 공통 설정 LLM_MODEL은 읽지 않음 (운영 값이 단계 기본값을 덮지 않게)
 */
@Component
public class LlmTaskSettings {

    private static final String MODEL_PROPERTY_PREFIX = "LLM_MODEL_";
    private static final String THINKING_PROPERTY_PREFIX = "LLM_THINKING_";

    private final Environment environment;
    private final SeoulitExpansionProperties expansionProperties;

    public LlmTaskSettings(Environment environment, SeoulitExpansionProperties expansionProperties) {
        this.environment = environment;
        this.expansionProperties = expansionProperties;
    }

    public String findModel(LlmTask task) {
        String configuredModel = environment.getProperty(MODEL_PROPERTY_PREFIX + task.getSettingName());
        return configuredModel == null || configuredModel.isBlank() ? task.getDefaultModel() : configuredModel.trim();
    }

    // 사고(thinking) 끄기 여부: 환경변수 LLM_THINKING_{설정 이름} (off / on)
    public boolean isThinkingDisabled(LlmTask task) {
        String configuredValue = environment.getProperty(THINKING_PROPERTY_PREFIX + task.getSettingName());
        return configuredValue == null || configuredValue.isBlank()
                ? task.isThinkingDisabledByDefault()
                : "off".equalsIgnoreCase(configuredValue.trim());
    }

    // 2차 모델이 1차와 같으면 다른 하위 모델로 (대체 경로 유지)
    public String findFallbackModel(LlmTask task) {
        String fallbackModel = expansionProperties.fallback().llmModel();
        String primaryModel = findModel(task);
        if (!primaryModel.equals(fallbackModel)) {
            return fallbackModel;
        }
        return primaryModel.equals(LlmModelIds.SONNET) ? LlmModelIds.HAIKU : LlmModelIds.SONNET;
    }

    // 지금 설정에서 호출될 수 있는 모델 (단계별 1차·2차)
    public Set<String> findActiveModels() {
        return Arrays.stream(LlmTask.values())
                .flatMap(task -> Stream.of(findModel(task), findFallbackModel(task)))
                .collect(Collectors.toSet());
    }
}
