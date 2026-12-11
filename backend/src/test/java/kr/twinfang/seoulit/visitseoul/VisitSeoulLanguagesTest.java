package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class VisitSeoulLanguagesTest {

    @Test
    void findsSupportedLanguageIgnoringCaseAndSpaces() {
        assertThat(VisitSeoulLanguages.findSupportedLanguage(" zh-cn ")).contains("zh-CN");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("ZH-tw")).contains("zh-TW");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("RU")).contains("ru");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("ms")).isEmpty();
        assertThat(VisitSeoulLanguages.findSupportedLanguage(null)).isEmpty();
    }

    @Test
    void sendsEnglishToDataServerWhenLanguageIsUnsupported() {
        assertThat(VisitSeoulLanguages.toDataServerLanguage("ja")).isEqualTo("ja");
        assertThat(VisitSeoulLanguages.toDataServerLanguage("ko")).isEqualTo("ko");
        assertThat(VisitSeoulLanguages.toDataServerLanguage("xx")).isEqualTo("en");
        assertThat(VisitSeoulLanguages.toDataServerLanguage(null)).isEqualTo("en");
    }

    @Test
    void namesEverySupportedLanguageForPrompts() {
        assertThat(VisitSeoulLanguages.ALL_LANGUAGES)
                .allSatisfy(language -> assertThat(VisitSeoulLanguages.toEnglishName(language)).isNotBlank());
        assertThat(VisitSeoulLanguages.toEnglishName("zh-TW")).isEqualTo("Traditional Chinese");
        assertThat(VisitSeoulLanguages.toEnglishName("unknown")).isEqualTo("English");
    }
}
