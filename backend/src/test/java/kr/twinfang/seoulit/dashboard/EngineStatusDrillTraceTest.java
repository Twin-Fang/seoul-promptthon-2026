package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import kr.twinfang.seoulit.common.KoreanCodeLabels;
import org.junit.jupiter.api.Test;

/**
 * 점검용 강제 실패 판별(기록된 모델명 기준)과 내보내기용 언어 이름
 */
class EngineStatusDrillTraceTest {

    private static final String PRIMARY_MODEL = "primary-model";
    private static final String SECONDARY_MODEL = "secondary-model";

    @Test
    void marksUnknownModelNameAsDrillTrace() {
        assertThat(EngineStatusService.isDrillModel("claude-invalid-model-b", PRIMARY_MODEL, SECONDARY_MODEL))
                .isTrue();
    }

    @Test
    void keepsConfiguredModelsAndUnrecordedModelAsRealFailures() {
        assertThat(EngineStatusService.isDrillModel(SECONDARY_MODEL, PRIMARY_MODEL, SECONDARY_MODEL)).isFalse();
        assertThat(EngineStatusService.isDrillModel(PRIMARY_MODEL, PRIMARY_MODEL, SECONDARY_MODEL)).isFalse();
        assertThat(EngineStatusService.isDrillModel(null, PRIMARY_MODEL, SECONDARY_MODEL)).isFalse();
    }

    @Test
    void namesLanguagesInKoreanIncludingRegionalCodes() {
        assertThat(KoreanCodeLabels.toLanguageName("th")).isEqualTo("태국어");
        assertThat(KoreanCodeLabels.toLanguageName("en-US")).isEqualTo("영어");
        assertThat(KoreanCodeLabels.toLanguageName("zh-TW")).isEqualTo("중국어 번체");
        assertThat(KoreanCodeLabels.toLanguageName("xx")).isEqualTo("xx");
    }
}
