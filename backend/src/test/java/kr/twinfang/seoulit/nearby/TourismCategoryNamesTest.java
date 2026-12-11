package kr.twinfang.seoulit.nearby;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TourismCategoryNamesTest {

    @Test
    void convertsEveryCodeToKoreanName() {
        assertThat(TourismCategoryNames.toDisplayName("AC", "ko")).isEqualTo("숙박");
        assertThat(TourismCategoryNames.toDisplayName("EV", "ko")).isEqualTo("축제·공연·행사");
        assertThat(TourismCategoryNames.toDisplayName("EX", "ko")).isEqualTo("체험관광");
        assertThat(TourismCategoryNames.toDisplayName("FD", "ko")).isEqualTo("음식");
        assertThat(TourismCategoryNames.toDisplayName("HS", "ko")).isEqualTo("역사관광");
        assertThat(TourismCategoryNames.toDisplayName("LS", "ko")).isEqualTo("레포츠");
        assertThat(TourismCategoryNames.toDisplayName("NA", "ko")).isEqualTo("자연관광");
        assertThat(TourismCategoryNames.toDisplayName("SH", "ko")).isEqualTo("쇼핑");
        assertThat(TourismCategoryNames.toDisplayName("VE", "ko")).isEqualTo("문화관광");
    }

    @Test
    void convertsCodesToEnglishName() {
        assertThat(TourismCategoryNames.toDisplayName("FD", "en")).isEqualTo("Food");
        assertThat(TourismCategoryNames.toDisplayName("EV", "en")).isEqualTo("Festival & Event");
        assertThat(TourismCategoryNames.toDisplayName("VE", "en")).isEqualTo("Culture");
    }

    @Test
    void hidesUnknownCodes() {
        assertThat(TourismCategoryNames.toDisplayName("ZZ", "ko")).isNull();
        assertThat(TourismCategoryNames.toDisplayName("XYZ", "en")).isNull();
    }

    @Test
    void keepsAlreadyNamedValues() {
        assertThat(TourismCategoryNames.toDisplayName("축제-문화/예술", "ko")).isEqualTo("축제-문화/예술");
        assertThat(TourismCategoryNames.toDisplayName("Museum", "en")).isEqualTo("Museum");
        assertThat(TourismCategoryNames.toDisplayName("축제", "en")).isNull();
        assertThat(TourismCategoryNames.toDisplayName(null, "ko")).isNull();
        assertThat(TourismCategoryNames.toDisplayName(" ", "ko")).isNull();
    }
}
