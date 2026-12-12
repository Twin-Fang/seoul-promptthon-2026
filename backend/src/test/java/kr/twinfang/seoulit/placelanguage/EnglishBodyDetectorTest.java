package kr.twinfang.seoulit.placelanguage;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class EnglishBodyDetectorTest {

    private static final String ENGLISH_BODY =
            "Doosan Art Center is a performing arts venue that presents theater and dance, and it has a gallery.";

    @Test
    void rejectsEnglishBodyForSpanishFrenchGerman() {
        for (String language : List.of("es", "fr", "de")) {
            assertThat(EnglishBodyDetector.isEnglishBody(ENGLISH_BODY, language)).as(language).isTrue();
        }
    }

    @Test
    void acceptsRealTranslations() {
        assertThat(EnglishBodyDetector.isEnglishBody(
                "El Doosan Art Center es un espacio de artes escénicas que presenta teatro y danza, con una galería.",
                "es")).isFalse();
        assertThat(EnglishBodyDetector.isEnglishBody(
                "Le Doosan Art Center est un lieu de spectacle qui présente du théâtre et de la danse, avec une galerie.",
                "fr")).isFalse();
        assertThat(EnglishBodyDetector.isEnglishBody(
                "Das Doosan Art Center ist ein Veranstaltungsort, der Theater und Tanz zeigt, mit einer Galerie.",
                "de")).isFalse();
    }

    @Test
    void allowsShortEnglishNamesAndOtherLanguages() {
        assertThat(EnglishBodyDetector.isEnglishBody("The Museum of Modern Art", "es")).isFalse();
        assertThat(EnglishBodyDetector.isEnglishBody("Doosan Art Center", "fr")).isFalse();
        assertThat(EnglishBodyDetector.isEnglishBody(ENGLISH_BODY, "ja")).isFalse();
        assertThat(EnglishBodyDetector.isEnglishBody(ENGLISH_BODY, "zh-CN")).isFalse();
    }

    @Test
    void keepValidTranslationsRejectsEnglishSummaryButKeepsEnglishName() {
        Map<String, String> source = Map.of("title", "두산아트센터", "summary", "공연장입니다. 연극과 무용을 올립니다.");
        TranslatedTextList output = new TranslatedTextList(List.of(
                new TranslatedTextList.Entry("title", "Doosan Art Center"),
                new TranslatedTextList.Entry("summary", ENGLISH_BODY)));

        assertThat(PlaceTextTranslator.keepValidTranslations(source, output, "es"))
                .containsEntry("title", "Doosan Art Center").doesNotContainKey("summary");
        // ja는 기존 동작 유지 (영어 본문 검사 없음)
        assertThat(PlaceTextTranslator.keepValidTranslations(source, output, "ja")).containsKey("summary");
    }
}
