package kr.twinfang.seoulit.seoulcard;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class SeoulCardPropertiesTest {

    @Test
    void treatsNullListsAsEmpty() {
        SeoulCardProperties properties = new SeoulCardProperties(null, null);

        assertThat(properties.events()).isEmpty();
        assertThat(properties.attractions()).isEmpty();
    }

    @Test
    void stripsNamesAndFallsBackToKoreanNameWhenEnglishNameIsBlank() {
        SeoulCardProperties properties = new SeoulCardProperties(
                List.of(new SeoulCardProperties.CardName("  서울달 ", " Seoul Moon "),
                        new SeoulCardProperties.CardName("광화문마켓", " ")),
                null);

        assertThat(properties.events()).containsExactly(
                new SeoulCardProperties.CardName("서울달", "Seoul Moon"),
                new SeoulCardProperties.CardName("광화문마켓", "광화문마켓"));
    }

    @Test
    void dropsEntriesWithBlankName() {
        SeoulCardProperties properties = new SeoulCardProperties(
                List.of(new SeoulCardProperties.CardName(null, "Seoul Moon"),
                        new SeoulCardProperties.CardName("  ", null),
                        new SeoulCardProperties.CardName("광화문마켓", null)),
                List.of(new SeoulCardProperties.CardName("", "Empty")));

        assertThat(properties.events()).containsExactly(
                new SeoulCardProperties.CardName("광화문마켓", "광화문마켓"));
        assertThat(properties.attractions()).isEmpty();
    }
}
