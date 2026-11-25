package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import org.junit.jupiter.api.Test;

/**
 * 방문 시각 제안: 방문 시간대(09~20시) 우선, 없으면 전체 예측
 */
class RouteServiceVisitTimeTest {

    private final RouteService routeService = new RouteService(null, null, null, null, null);

    @Test
    void choosesQuietestTimeWithinVisitingHoursEvenWhenNightIsQuieter() {
        List<CongestionForecast> forecasts = List.of(
                forecastAt("2026-11-25T18:00:00+09:00", "붐빔"),
                forecastAt("2026-11-25T19:00:00+09:00", "보통"),
                forecastAt("2026-11-25T23:00:00+09:00", "여유"));

        Optional<CongestionForecast> suggestedForecast = routeService.findQuietestForecast(forecasts);

        assertThat(suggestedForecast).isPresent();
        assertThat(suggestedForecast.get().time().getHour()).isEqualTo(19);
    }

    @Test
    void fallsBackToAllForecastsWhenNoneIsWithinVisitingHours() {
        List<CongestionForecast> forecasts = List.of(
                forecastAt("2026-11-25T22:00:00+09:00", "보통"),
                forecastAt("2026-11-25T23:00:00+09:00", "여유"));

        Optional<CongestionForecast> suggestedForecast = routeService.findQuietestForecast(forecasts);

        assertThat(suggestedForecast).isPresent();
        assertThat(suggestedForecast.get().time().getHour()).isEqualTo(23);
    }

    private static CongestionForecast forecastAt(String isoTime, String congestionLevel) {
        return new CongestionForecast(OffsetDateTime.parse(isoTime), congestionLevel);
    }
}
