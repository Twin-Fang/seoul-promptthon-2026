package kr.twinfang.seoulit.citydata;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 장소 카드의 realtime 칸: 가까운 지역 이름·거리와 실시간 값
 * dataSource: LIVE 실제 도시데이터, DEMO 예시 값 (화면에 "예시 데이터" 배지)
 */
public record RealtimeAreaInfo(
        String areaName,
        int distanceMeters,
        String congestionLevel,
        String congestionMessage,
        OffsetDateTime measuredAt,
        Double temperatureCelsius,
        String precipitationMessage,
        List<CongestionForecast> forecasts,
        RealtimeDataSource dataSource) {

    public static RealtimeAreaInfo from(
            NearestCityArea nearestCityArea, RealtimeAreaSnapshot snapshot, RealtimeDataSource dataSource) {
        return new RealtimeAreaInfo(
                nearestCityArea.cityArea().areaName(),
                nearestCityArea.distanceMeters(),
                snapshot.congestionLevel(),
                snapshot.congestionMessage(),
                snapshot.measuredAt(),
                snapshot.temperatureCelsius(),
                snapshot.precipitationMessage(),
                snapshot.forecasts(),
                dataSource);
    }
}
