package kr.twinfang.seoulit.placelanguage;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class OpeningHoursTermTranslationsTest {

    // 이슈 재현 문구: 평일·주말·마지막 주문·준비시간 낱말만 바뀌고 시각은 그대로
    @Test
    void translatesWeekdayAndLastOrderTerms() {
        assertThat(OpeningHoursTermTranslations.translate("평일 09:00~18:00 (마지막 주문 17:30)", "en"))
                .isEqualTo("Weekdays 09:00~18:00 (Last order 17:30)");
        assertThat(OpeningHoursTermTranslations.translate("주말 09:00~21:00", "zh-TW")).isEqualTo("週末 09:00~21:00");
        assertThat(OpeningHoursTermTranslations.translate("평일 11:30~20:30 (준비시간 14:00~16:00)", "de"))
                .isEqualTo("Werktags 11:30~20:30 (Vorbereitungszeit 14:00~16:00)");
        assertThat(OpeningHoursTermTranslations.translate("연중무휴", "ru")).isEqualTo("Без выходных");
    }

    // 요일: 전체 이름, 한 글자 범위, 숫자·한글에 붙은 글자는 건드리지 않음
    @Test
    void translatesWeekdayNamesWithoutTouchingMonthsOrWords() {
        assertThat(OpeningHoursTermTranslations.translate("월~금 10:00-20:00 / 일요일 휴무", "fr"))
                .isEqualTo("lun.~ven. 10:00-20:00 / dimanche Fermé");
        assertThat(OpeningHoursTermTranslations.translate("12월 1일 휴무", "en")).contains("12월");
        assertThat(OpeningHoursTermTranslations.isFullyTranslated(
                OpeningHoursTermTranslations.translate("12월 1일 휴무", "en"))).isFalse();
    }

    // 표에 없는 문장이 남으면 완전히 바뀐 것이 아님 (AI 번역으로 넘김)
    @Test
    void reportsRemainingKoreanSentence() {
        String translated = OpeningHoursTermTranslations.translate("생태숲 : 05:30~21:30 야간개장", "es");

        assertThat(OpeningHoursTermTranslations.isFullyTranslated(translated)).isFalse();
    }

    @Test
    void keepsKoreanScreenAndPlainTimes() {
        assertThat(OpeningHoursTermTranslations.translate("평일 09:00", "ko")).isEqualTo("평일 09:00");
        assertThat(OpeningHoursTermTranslations.translate("09:00~18:00", "en")).isEqualTo("09:00~18:00");
        assertThat(OpeningHoursTermTranslations.translate(null, "en")).isNull();
    }
}
