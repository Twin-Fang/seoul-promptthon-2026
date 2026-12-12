package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/**
 * 동네 한국어 표시: 저장된 한국어 이름 > 낱말 표 > 원래 값
 */
class NeighborhoodKoreanNamesTest {

    @Test
    void prefersStoredKoreanNameOverTable() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Seongsu", " 성수 ")).isEqualTo("성수");
    }

    @Test
    void usesTableIgnoringCaseSpacingHyphenAndSuffix() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Myeongdong", null)).isEqualTo("명동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Seongsu-dong", "")).isEqualTo("성수동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("YEONGDEUNGPO", null)).isEqualTo("영등포");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Gimpo Airport", null)).isEqualTo("김포공항");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Jeong-dong", null)).isEqualTo("정동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Jung-gu", null)).isEqualTo("중구");
    }

    @Test
    void keepsUnknownNamesAndReturnsNullForBlank() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Unknownville", null)).isEqualTo("Unknownville");
        assertThat(NeighborhoodKoreanNames.toDisplayName("망원동", null)).isEqualTo("망원동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("  ", null)).isNull();
        assertThat(NeighborhoodKoreanNames.toDisplayName(null, null)).isNull();
    }
}
