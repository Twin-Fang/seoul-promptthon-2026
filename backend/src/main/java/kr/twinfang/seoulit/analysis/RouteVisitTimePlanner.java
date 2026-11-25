package kr.twinfang.seoulit.analysis;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import kr.twinfang.seoulit.citydata.CongestionLevel;

/**
 * 코스 방문 시각 계획: 코스 순서대로 > 앞 경유지 시각 + 1시간 이후 > 방문 시간대(09~20시) 후보 최대 3개 중 가장 한산한 시각
 * 시각은 경유지마다 반드시 늦어짐, 오늘 남은 시각이 없으면 다음 날 방문 시간대로 이어감, 그래도 없으면 그 경유지부터 제안 없음
 */
public final class RouteVisitTimePlanner {

    // 방문 시각 제안 범위 (시, Asia/Seoul): 밤·새벽 시각 제안 방지
    static final int VISITING_START_HOUR = 9;
    static final int VISITING_END_HOUR = 20;
    // 경유지 사이 최소 간격 (머무는 시간 + 이동)
    static final int MINIMUM_HOURS_BETWEEN_STOPS = 1;
    // 한 경유지에서 비교하는 후보 시각 수
    static final int MAXIMUM_CANDIDATE_HOUR_COUNT = 3;

    private RouteVisitTimePlanner() {
    }

    /**
     * 경유지별 예측 목록(코스 순서) > 경유지별 제안 예측 (제안이 없는 경유지는 null, 한 번 끊기면 뒤도 모두 null)
     */
    public static List<CongestionForecast> planVisitTimes(List<List<CongestionForecast>> forecastsByStop) {
        List<CongestionForecast> suggestedForecasts = new ArrayList<>();
        OffsetDateTime earliestAllowedTime = null;
        boolean hasBrokenChain = false;
        for (List<CongestionForecast> stopForecasts : forecastsByStop) {
            CongestionForecast suggestedForecast =
                    hasBrokenChain ? null : chooseForecast(stopForecasts, earliestAllowedTime);
            suggestedForecasts.add(suggestedForecast);
            if (suggestedForecast == null) {
                hasBrokenChain = true;
                continue;
            }
            earliestAllowedTime = suggestedForecast.time().plusHours(MINIMUM_HOURS_BETWEEN_STOPS);
        }
        return suggestedForecasts;
    }

    // 허용 시각 이후의 방문 시간대 예측 > 가장 이른 날의 앞 3개 > 혼잡이 가장 낮은 것 (같으면 이른 시각)
    private static CongestionForecast chooseForecast(
            List<CongestionForecast> stopForecasts, OffsetDateTime earliestAllowedTime) {
        if (stopForecasts == null) {
            return null;
        }
        List<CongestionForecast> visitableForecasts = stopForecasts.stream()
                .filter(forecast -> forecast.time() != null && isWithinVisitingHours(forecast))
                .filter(forecast -> earliestAllowedTime == null || !forecast.time().isBefore(earliestAllowedTime))
                .sorted(Comparator.comparing(CongestionForecast::time))
                .toList();
        if (visitableForecasts.isEmpty()) {
            return null;
        }
        CongestionForecast earliestForecast = visitableForecasts.get(0);
        return visitableForecasts.stream()
                .filter(forecast -> isSameDay(forecast, earliestForecast))
                .limit(MAXIMUM_CANDIDATE_HOUR_COUNT)
                .min(Comparator.comparingInt(
                                (CongestionForecast forecast) -> CongestionLevel.toRank(forecast.congestionLevel()))
                        .thenComparing(CongestionForecast::time))
                .orElse(null);
    }

    private static boolean isWithinVisitingHours(CongestionForecast forecast) {
        int hourOfDay = forecast.time().getHour();
        return hourOfDay >= VISITING_START_HOUR && hourOfDay <= VISITING_END_HOUR;
    }

    private static boolean isSameDay(CongestionForecast forecast, CongestionForecast otherForecast) {
        return forecast.time().toLocalDate().equals(otherForecast.time().toLocalDate());
    }
}
