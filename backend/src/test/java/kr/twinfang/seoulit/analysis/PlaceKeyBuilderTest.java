package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PlaceKeyBuilderTest {

    @Test
    void buildsOfficialKeyFromBaseId() {
        assertThat(PlaceKeyBuilder.buildOfficialKey("031927")).isEqualTo("official:031927");
        assertThat(PlaceKeyBuilder.isOfficialKey("official:031927")).isTrue();
    }

    @Test
    void buildsNameKeyInLowerCaseWithoutSpacesOrSymbols() {
        assertThat(PlaceKeyBuilder.buildNameKey("Seoul's Best Salt Bread")).isEqualTo("name:seoulsbestsaltbread");
        assertThat(PlaceKeyBuilder.isOfficialKey("name:seoulsbestsaltbread")).isFalse();
    }

    @Test
    void usesFirstNonBlankNameCandidate() {
        assertThat(PlaceKeyBuilder.buildNameKey("", null, "달빛 소금빵 연구소")).isEqualTo("name:달빛소금빵연구소");
    }
}
