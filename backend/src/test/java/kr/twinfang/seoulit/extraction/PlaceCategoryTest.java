package kr.twinfang.seoulit.extraction;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

// 분류 확정 (#456): 공식 데이터 분류가 AI 추정보다 우선
class PlaceCategoryTest {

    @Test
    void prefersKnownOfficialCategoryOverExtractedOne() {
        assertThat(PlaceCategory.resolveCategoryGroup("restaurant", "shopping")).isEqualTo("shopping");
    }

    @Test
    void keepsExtractedCategoryWhenOfficialCategoryIsMissingOrUnknown() {
        assertThat(PlaceCategory.resolveCategoryGroup("restaurant", null)).isEqualTo("restaurant");
        assertThat(PlaceCategory.resolveCategoryGroup("restaurant", "etc")).isEqualTo("restaurant");
    }
}
