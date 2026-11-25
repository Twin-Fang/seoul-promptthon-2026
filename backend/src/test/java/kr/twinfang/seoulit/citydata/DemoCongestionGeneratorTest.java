package kr.twinfang.seoulit.citydata;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.Set;
import org.junit.jupiter.api.Test;

class DemoCongestionGeneratorTest {

    private static final Set<String> VALID_LEVELS = Set.of("여유", "보통", "약간 붐빔", "붐빔");
    private static final OffsetDateTime AFTERNOON = OffsetDateTime.parse("2026-11-25T15:42:10+09:00");

    private final DemoCongestionGenerator demoCongestionGenerator = new DemoCongestionGenerator();

    @Test
    void returnsSameValuesForSameAreaAndHour() {
        RealtimeAreaSnapshot firstSnapshot = demoCongestionGenerator.generateSnapshot("익선동", AFTERNOON);
        RealtimeAreaSnapshot laterInSameHour = demoCongestionGenerator.generateSnapshot("익선동", AFTERNOON.plusMinutes(9));

        assertThat(laterInSameHour).isEqualTo(firstSnapshot);
    }

    @Test
    void buildsTwelveHourlyForecastsStartingNextHour() {
        RealtimeAreaSnapshot snapshot = demoCongestionGenerator.generateSnapshot("성수카페거리", AFTERNOON);

        assertThat(snapshot.measuredAt()).isEqualTo(OffsetDateTime.parse("2026-11-25T15:00:00+09:00"));
        assertThat(snapshot.forecasts()).hasSize(DemoCongestionGenerator.FORECAST_HOUR_COUNT);
        assertThat(snapshot.forecasts().get(0).time()).isEqualTo(OffsetDateTime.parse("2026-11-25T16:00:00+09:00"));
        assertThat(snapshot.forecasts().get(11).time()).isEqualTo(OffsetDateTime.parse("2026-11-26T03:00:00+09:00"));
        assertThat(snapshot.forecasts()).allMatch(forecast -> VALID_LEVELS.contains(forecast.congestionLevel()));
    }

    @Test
    void usesOnlyFourCongestionLevelsAndPlausibleTemperature() {
        for (String areaName : new String[] {"익선동", "경복궁", "명동 관광특구", "홍대 관광특구"}) {
            for (int hour = 0; hour < 24; hour++) {
                assertThat(VALID_LEVELS).contains(demoCongestionGenerator.chooseCongestionLevel(areaName, hour));
            }
            RealtimeAreaSnapshot snapshot = demoCongestionGenerator.generateSnapshot(areaName, AFTERNOON);
            assertThat(snapshot.temperatureCelsius()).isBetween(0.0, 15.0);
            assertThat(snapshot.precipitationMessage()).isNull();
        }
    }

    @Test
    void isQuietAtDawnAndBusierAtLunch() {
        assertThat(demoCongestionGenerator.chooseCongestionLevel("인사동", 4)).isIn("여유", "보통");
        assertThat(CongestionLevel.toRank(demoCongestionGenerator.chooseCongestionLevel("인사동", 12)))
                .isGreaterThan(CongestionLevel.toRank(demoCongestionGenerator.chooseCongestionLevel("인사동", 4)));
    }
}
