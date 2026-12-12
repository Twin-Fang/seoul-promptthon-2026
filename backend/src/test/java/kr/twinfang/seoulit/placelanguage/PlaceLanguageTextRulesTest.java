package kr.twinfang.seoulit.placelanguage;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PlaceLanguageTextRulesTest {

    @Test
    void needsTranslationWhenHangulRemainsOrDataIsAnotherForeignLanguage() {
        assertThat(ScreenLanguageText.needsTranslation("두산아트센터", "ja", "ko")).isTrue();
        // es 요청에 영어로 대신 온 글
        assertThat(ScreenLanguageText.needsTranslation("Doosan Art Center", "es", "en")).isTrue();
        assertThat(ScreenLanguageText.needsTranslation("Centro de arte", "es", "es")).isFalse();
        // 한글이 없는 고유 표기·숫자는 그대로
        assertThat(ScreenLanguageText.needsTranslation("Space 111", "ja", "ko")).isFalse();
        assertThat(ScreenLanguageText.needsTranslation("02-708-5001", "ja", "ko")).isFalse();
        // 한국어 화면에 외국어만 있을 때
        assertThat(ScreenLanguageText.needsTranslation("Closed on Mondays", "ko", "en")).isTrue();
        assertThat(ScreenLanguageText.needsTranslation("월요일 휴무", "ko", "ko")).isFalse();
    }

    @Test
    void translatesLineNamesInsideSubwayInfoForEveryScreenLanguage() {
        String koreanSubwayInfo = "홍대입구 (2호선, 경의중앙선, 공항철도1호선) 241m\n서울역 (1호선) 300m";
        assertThat(PlaceTermTranslations.toSubwayInfoText(koreanSubwayInfo, "ja"))
                .isEqualTo("홍대입구 (2号線, 京義・中央線, 空港鉄道) 241m\n서울역 (1号線) 300m");
        assertThat(PlaceTermTranslations.toSubwayInfoText(koreanSubwayInfo, "en"))
                .isEqualTo("홍대입구 (Line 2, Gyeongui-Jungang Line, AREX) 241m\n서울역 (Line 1) 300m");
        for (String language : new String[] {"zh-CN", "zh-TW", "de", "ru", "es", "fr"}) {
            assertThat(PlaceTermTranslations.toSubwayInfoText(koreanSubwayInfo, language)).doesNotContain("호선", "경의중앙선", "공항철도");
        }
        assertThat(PlaceTermTranslations.toSubwayInfoText(koreanSubwayInfo, "ko")).isEqualTo(koreanSubwayInfo);
        assertThat(PlaceTermTranslations.toSubwayInfoText(null, "ja")).isNull();
        // 괄호 노선 표기가 없는 줄은 그대로
        assertThat(PlaceTermTranslations.toSubwayInfoText("종로5가 202m", "ja")).isEqualTo("종로5가 202m");
    }

    @Test
    void numberGuardComparesDigitsAndUrls() {
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("종로33길 15, 02-708-5001", "Jongno 33-gil 15, 02-708-5001")).isTrue();
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("종로33길 15", "Jongno 33-gil 51")).isFalse();
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("www.a.com 참고", "See www.b.com")).isFalse();
    }

    @Test
    void translatesLineNamesAndFixedAccessibilityPhrases() {
        assertThat(PlaceTermTranslations.toLineName("1호선", "ja")).isEqualTo("1号線");
        assertThat(PlaceTermTranslations.toLineName("2호선", "es")).isEqualTo("Línea 2");
        assertThat(PlaceTermTranslations.toLineName("경의중앙선", "de")).isEqualTo("Gyeongui-Jungang Line");
        assertThat(PlaceTermTranslations.toLineName("1호선", "ko")).isEqualTo("1호선");
        // 한자 문화권 화면은 이름 있는 노선도 현지 표기
        assertThat(PlaceTermTranslations.toLineName("경의중앙선", "ja")).isEqualTo("京義・中央線");
        assertThat(PlaceTermTranslations.toLineName("분당선", "zh-TW")).isEqualTo("盆唐線");
        assertThat(PlaceTermTranslations.toLineName("분당선", "zh-CN")).isEqualTo("盆唐线");
        assertThat(PlaceTermTranslations.toAccessibilityPhrase("엘리베이터 있음", "zh-TW")).isEqualTo("有電梯");
        // 표에 없는 값은 그대로 (AI 번역 대상)
        assertThat(PlaceTermTranslations.toAccessibilityPhrase("대여가능 (수동 2대)", "ja")).isEqualTo("대여가능 (수동 2대)");
    }

    @Test
    void formatsTranslatedNameWithKoreanOriginal() {
        assertThat(NameWithOriginal.format("斗山アートセンター", "두산아트센터", "ja")).isEqualTo("斗山アートセンター (두산아트센터)");
        assertThat(NameWithOriginal.format("두산아트센터", "두산아트센터", "ko")).isEqualTo("두산아트센터");
        assertThat(NameWithOriginal.format("Space 111", "Space 111", "ja")).isEqualTo("Space 111");
    }

    // 서수 접두 "제2"는 번역에서 낱말이 되어도 허용, 그 밖의 숫자 변경은 거부
    @Test
    void numberGuardAllowsOrdinalPrefixWordButNotOtherChanges() {
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("제2캠퍼스 10:00 개관", "Deuxième campus ouvert 10:00")).isTrue();
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("제2캠퍼스 10:00 개관", "Deuxième campus ouvert 11:00")).isFalse();
    }

    // 반복되는 숫자는 한 번만 써도 허용 (1월 1일 > 1 de enero)
    @Test
    void numberGuardAllowsRepeatedNumberWrittenOnce() {
        assertThat(TranslationNumberGuard.hasSameNumbersAndUrls("1월 1일", "1 de enero")).isTrue();
    }
}
