package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/**
 * 언어 코드 집계: 언어가 아닌 특수 코드는 other 로 모으고 실제 언어는 그대로
 */
class ContentLanguageCodesTest {

    @Test
    void groupsNonLanguageCodesIntoOther() {
        for (String code : new String[] {"zx", "zxx", "und", "MUL", "mis"}) {
            assertThat(ContentLanguageCodes.toGroupingCode(code)).isEqualTo("other");
        }
    }

    @Test
    void keepsRealLanguageCodes() {
        assertThat(ContentLanguageCodes.toGroupingCode("ja")).isEqualTo("ja");
        assertThat(ContentLanguageCodes.toGroupingCode("zh-TW")).isEqualTo("zh-TW");
        assertThat(ContentLanguageCodes.toGroupingCode(null)).isNull();
    }
}
