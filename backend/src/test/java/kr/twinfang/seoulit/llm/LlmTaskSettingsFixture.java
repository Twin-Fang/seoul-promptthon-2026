package kr.twinfang.seoulit.llm;

import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import org.springframework.mock.env.MockEnvironment;

/**
 * 테스트용 단계별 모델 설정 (환경변수 없음 = 단계 기본값)
 */
public final class LlmTaskSettingsFixture {

    private LlmTaskSettingsFixture() {
    }

    public static LlmTaskSettings create() {
        return create(new MockEnvironment());
    }

    public static LlmTaskSettings create(MockEnvironment environment) {
        return new LlmTaskSettings(environment, ExpansionPropertiesFixture.create());
    }
}
