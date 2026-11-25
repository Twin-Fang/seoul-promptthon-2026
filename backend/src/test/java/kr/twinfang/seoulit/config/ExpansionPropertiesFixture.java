package kr.twinfang.seoulit.config;

import java.util.List;

/**
 * 테스트용 2차 확장 설정 (네트워크 없는 값)
 */
public final class ExpansionPropertiesFixture {

    public static final String FALLBACK_MODEL = "claude-sonnet-5-5";

    private ExpansionPropertiesFixture() {
    }

    public static SeoulitExpansionProperties create(boolean isDemoFillEnabled) {
        return new SeoulitExpansionProperties(
                new SeoulitExpansionProperties.Database("", "", ""),
                new SeoulitExpansionProperties.Embedding("http://embedding.invalid", "key", "", 1, 64, 2),
                new SeoulitExpansionProperties.Pricing(4.0, 20.0, 3),
                new SeoulitExpansionProperties.Citydata(isDemoFillEnabled),
                new SeoulitExpansionProperties.Collection(5, null),
                new SeoulitExpansionProperties.Fallback("", 25, 120, false, List.of()));
    }

    public static SeoulitExpansionProperties create() {
        return create(true);
    }
}
