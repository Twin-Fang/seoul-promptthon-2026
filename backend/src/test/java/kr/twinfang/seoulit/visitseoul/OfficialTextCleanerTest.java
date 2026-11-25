package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class OfficialTextCleanerTest {

    @Test
    void removesEmphasisAsterisks() {
        assertThat(OfficialTextCleaner.clean("Daily 10:30 - 22:00 *Closed Sundays*"))
                .isEqualTo("Daily 10:30 - 22:00 Closed Sundays");
        assertThat(OfficialTextCleaner.clean("**매주 월요일** 휴무")).isEqualTo("매주 월요일 휴무");
    }

    @Test
    void collapsesRepeatedSpacesAndSpaceBeforeComma() {
        assertThat(OfficialTextCleaner.clean("Subway Line 1/ 3/ 5  Jongno 3-ga Station  Exit 4 ,    209m"))
                .isEqualTo("Subway Line 1/ 3/ 5 Jongno 3-ga Station Exit 4, 209m");
    }

    @Test
    void keepsLineBreaks() {
        assertThat(OfficialTextCleaner.clean("Mon - Fri  09:00 - 18:00  \n  *Sat*  10:00 - 15:00"))
                .isEqualTo("Mon - Fri 09:00 - 18:00\nSat 10:00 - 15:00");
    }

    @Test
    void keepsSingleAsteriskAndNull() {
        assertThat(OfficialTextCleaner.clean("5* hotel")).isEqualTo("5* hotel");
        assertThat(OfficialTextCleaner.clean(null)).isNull();
    }

    @Test
    void appliesToOfficialDetailTextFields() throws Exception {
        OfficialPlaceView officialPlaceView = OfficialPlaceView.fromDetail(new ObjectMapper().readTree("""
                {"id":"ENP1","baseId":"1","title":"Gamkkotdang",
                 "location":{"subwayInfo":"Line 3  Anguk Station  Exit 4 ,    209m"},
                 "operating":{"hours":"Daily 10:30 - 22:00 *Closed Sundays*"}}
                """));

        assertThat(officialPlaceView.subwayInfo()).isEqualTo("Line 3 Anguk Station Exit 4, 209m");
        assertThat(officialPlaceView.operatingHours()).isEqualTo("Daily 10:30 - 22:00 Closed Sundays");
    }
}
