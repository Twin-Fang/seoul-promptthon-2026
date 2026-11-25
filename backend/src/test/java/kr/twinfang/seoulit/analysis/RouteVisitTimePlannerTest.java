package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import org.junit.jupiter.api.Test;

/**
 * 코스 방문 시각 계획: 순서대로 늦어지는 시각, 후보 3개 중 가장 한산한 시각, 다음 날 이어가기, 끊기면 제안 없음
 */
class RouteVisitTimePlannerTest {

    @Test
    void givesStrictlyIncreasingTimesWhenEveryStopHasTheSameForecasts() {
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 10, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(forecasts, forecasts, forecasts));

        assertThat(suggestedForecasts).extracting(forecast -> forecast.time().getHour()).containsExactly(10, 11, 12);
    }

    @Test
    void choosesQuietestHourAmongNextThreeCandidates() {
        List<CongestionForecast> firstStopForecasts = List.of(
                forecastAt("2026-11-25T10:00:00+09:00", "붐빔"),
                forecastAt("2026-11-25T11:00:00+09:00", "보통"),
                forecastAt("2026-11-25T12:00:00+09:00", "여유"),
                forecastAt("2026-11-25T13:00:00+09:00", "여유"));
        List<CongestionForecast> secondStopForecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 8, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(firstStopForecasts, secondStopForecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(12);
        assertThat(suggestedForecasts.get(1).time().getHour()).isEqualTo(13);
    }

    @Test
    void ignoresQuieterHourOutsideTheThreeCandidateWindow() {
        List<CongestionForecast> forecasts = List.of(
                forecastAt("2026-11-25T10:00:00+09:00", "보통"),
                forecastAt("2026-11-25T11:00:00+09:00", "보통"),
                forecastAt("2026-11-25T12:00:00+09:00", "붐빔"),
                forecastAt("2026-11-25T13:00:00+09:00", "여유"));

        List<CongestionForecast> suggestedForecasts = RouteVisitTimePlanner.planVisitTimes(List.of(forecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(10);
    }

    @Test
    void skipsNightHoursAndContinuesOnNextDayVisitingHours() {
        // 19시부터 16시간: 19, 20, (21~08 방문 시간대 밖), 다음 날 09, 10
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T19:00:00+09:00", 16, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(forecasts, forecasts, forecasts, forecasts));

        assertThat(suggestedForecasts).extracting(forecast -> forecast.time().toString()).containsExactly(
                "2026-11-25T19:00+09:00", "2026-11-25T20:00+09:00", "2026-11-26T09:00+09:00",
                "2026-11-26T10:00+09:00");
    }

    @Test
    void returnsNullForStopAndAllLaterStopsWhenNoVisitingHourRemains() {
        List<CongestionForecast> eveningForecasts = hourlyForecasts("2026-11-25T19:00:00+09:00", 5, "보통");
        List<CongestionForecast> nextDayForecasts = hourlyForecasts("2026-11-26T09:00:00+09:00", 3, "여유");

        List<CongestionForecast> suggestedForecasts = RouteVisitTimePlanner.planVisitTimes(
                List.of(eveningForecasts, eveningForecasts, eveningForecasts, nextDayForecasts));

        assertThat(suggestedForecasts.get(0).time().getHour()).isEqualTo(19);
        assertThat(suggestedForecasts.get(1).time().getHour()).isEqualTo(20);
        assertThat(suggestedForecasts.get(2)).isNull();
        assertThat(suggestedForecasts.get(3)).isNull();
    }

    @Test
    void returnsNullForEveryStopWhenFirstStopHasNoForecast() {
        List<CongestionForecast> forecasts = hourlyForecasts("2026-11-25T10:00:00+09:00", 5, "보통");

        List<CongestionForecast> suggestedForecasts =
                RouteVisitTimePlanner.planVisitTimes(List.of(List.of(), forecasts));

        assertThat(suggestedForecasts).containsExactly(null, null);
    }

    private static List<CongestionForecast> hourlyForecasts(String firstIsoTime, int hourCount, String level) {
        OffsetDateTime firstTime = OffsetDateTime.parse(firstIsoTime);
        List<CongestionForecast> forecasts = new ArrayList<>();
        for (int hourOffset = 0; hourOffset < hourCount; hourOffset++) {
            forecasts.add(new CongestionForecast(firstTime.plusHours(hourOffset), level));
        }
        return forecasts;
    }

    private static CongestionForecast forecastAt(String isoTime, String congestionLevel) {
        return new CongestionForecast(OffsetDateTime.parse(isoTime), congestionLevel);
    }
}
