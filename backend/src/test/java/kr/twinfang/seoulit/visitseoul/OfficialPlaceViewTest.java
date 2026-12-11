package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class OfficialPlaceViewTest {

    @Test
    void mapsDetailAndCalculatesMissingLanguages() throws Exception {
        JsonNode detail = new ObjectMapper().readTree("""
                {"id":"ENP031927","baseId":"031927","title":"Gamkkotdang","summary":"A hanok cafe",
                 "location":{"address":"38, Donhwamun-ro 11da-gil","lat":37.5737976,"lng":126.9900835,
                             "subwayInfo":"Jongno 3-ga Station Exit 4"},
                 "operating":{"hours":"Daily 10:30 KST - 22:00 KST"},
                 "langCids":{"ko":"KOP031927","en":"ENP031927","ja":"JPP031927","zh-CN":"CNP031927",
                             "zh-TW":"TCP031927","ru":"RUP031927"},
                 "fetchedAt":"2026-08-16T20:03:06.854Z"}
                """);

        OfficialPlaceView officialPlaceView = OfficialPlaceView.fromDetail(detail);

        assertThat(officialPlaceView.baseId()).isEqualTo("031927");
        assertThat(officialPlaceView.operatingHours()).isEqualTo("Daily 10:30 KST - 22:00 KST");
        assertThat(officialPlaceView.availableLanguages()).containsExactly("ko", "en", "ja", "zh-CN", "zh-TW", "ru");
        assertThat(officialPlaceView.missingLanguages()).containsExactly("es", "fr", "de");
        assertThat(officialPlaceView.sourceFetchedAt()).hasToString("2026-08-17T05:03:06+09:00");
        assertThat(officialPlaceView.hasCoordinates()).isTrue();
    }

    @Test
    void leavesMissingFieldsNull() throws Exception {
        OfficialPlaceView officialPlaceView =
                OfficialPlaceView.fromDetail(new ObjectMapper().readTree("{\"id\":\"KOP1\",\"baseId\":\"1\"}"));

        assertThat(officialPlaceView.address()).isNull();
        assertThat(officialPlaceView.operatingHours()).isNull();
        assertThat(officialPlaceView.hasCoordinates()).isFalse();
        assertThat(officialPlaceView.missingLanguages()).hasSize(9);
    }
}
