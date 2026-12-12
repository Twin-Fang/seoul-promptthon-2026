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
    void translatesSeoulDongNamesInEveryRomanizationForm() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Sogyeok", null)).isEqualTo("소격동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Sogyeok-dong", null)).isEqualTo("소격동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("sogyeok dong", null)).isEqualTo("소격동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Seolleung", null)).isEqualTo("선릉");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Seosomun", null)).isEqualTo("서소문동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Sincheon", null)).isEqualTo("신천동");
    }

    @Test
    void translatesNumberedAdministrativeDong() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Dunchon 1-dong", null)).isEqualTo("둔촌1동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Gayang 2-dong", null)).isEqualTo("가양2동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Unknownville 3-dong", null)).isEqualTo("Unknownville 3-dong");
    }

    @Test
    void keepsExistingNamesWhenDongTableOverlaps() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Namsan", null)).isEqualTo("남산");
        assertThat(NeighborhoodKoreanNames.toDisplayName("Hongdae", null)).isEqualTo("홍대");
    }

    @Test
    void keepsUnknownNamesAndReturnsNullForBlank() {
        assertThat(NeighborhoodKoreanNames.toDisplayName("Unknownville", null)).isEqualTo("Unknownville");
        assertThat(NeighborhoodKoreanNames.toDisplayName("망원동", null)).isEqualTo("망원동");
        assertThat(NeighborhoodKoreanNames.toDisplayName("  ", null)).isNull();
        assertThat(NeighborhoodKoreanNames.toDisplayName(null, null)).isNull();
    }
}
