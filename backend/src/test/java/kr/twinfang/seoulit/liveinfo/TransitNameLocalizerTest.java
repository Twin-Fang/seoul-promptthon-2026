package kr.twinfang.seoulit.liveinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import org.junit.jupiter.api.Test;

class TransitNameLocalizerTest {

    private final NearbyNameLocalizer nearbyNameLocalizer = mock(NearbyNameLocalizer.class);
    private final TransitNameLocalizer localizer = new TransitNameLocalizer(nearbyNameLocalizer);
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String TRANSIT_JSON = """
            {"status":"ok","subwayArrivals":[{"station":"서울숲","line":"수인분당","direction":"왕십리행","message":"도착"}],
             "busStops":[{"name":"성수역4번출구","distanceMeters":10,"arrivals":[]}],"parkingLots":[],"bikeStations":[]}""";

    // 지하철 도착의 역 이름에 displayStation, 정류장은 displayName을 붙이고 원래 값은 그대로
    @Test
    void addsDisplayStationAndDisplayNameKeepingOriginalValues() throws Exception {
        when(nearbyNameLocalizer.localizeNames(any(), eq("en"))).thenReturn(Map.of("성수역4번출구", "Seongsu Station Exit 4 (성수역4번출구)"));
        when(nearbyNameLocalizer.translateStationNames(any(), eq("en"))).thenReturn(Map.of("서울숲", "Seoul Forest"));
        JsonNode transit = objectMapper.readTree(TRANSIT_JSON);

        JsonNode localized = localizer.localize(transit, "en");

        assertThat(localized.path("subwayArrivals").get(0).path("displayStation").asText()).isEqualTo("Seoul Forest");
        assertThat(localized.path("subwayArrivals").get(0).path("station").asText()).isEqualTo("서울숲");
        assertThat(localized.path("busStops").get(0).path("displayName").asText()).contains("Seongsu");
        assertThat(transit.path("subwayArrivals").get(0).has("displayStation")).isFalse();
    }

    @Test
    void returnsOriginalForKoreanScreen() throws Exception {
        JsonNode transit = objectMapper.readTree(TRANSIT_JSON);

        assertThat(localizer.localize(transit, "ko")).isSameAs(transit);
    }

    @Test
    void returnsOriginalWhenNothingWasTranslated() throws Exception {
        when(nearbyNameLocalizer.localizeNames(any(), any())).thenReturn(Map.of());
        when(nearbyNameLocalizer.translateStationNames(any(), any())).thenReturn(Map.of());
        JsonNode transit = objectMapper.readTree(TRANSIT_JSON);

        assertThat(localizer.localize(transit, "de")).isSameAs(transit);
    }
}
