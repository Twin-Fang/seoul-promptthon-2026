package kr.twinfang.seoulit.citydata;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * 데이터 서버 get_city_now 응답 > realtime 값: 지역 이름과 혼잡 단계가 있을 때만
 * 숫자·시각은 서울시 원문 문자열
 */
final class CityNowMapper {

    private CityNowMapper() {
    }

    static Optional<RealtimeAreaInfo> toRealtimeAreaInfo(JsonNode cityNow) {
        JsonNode crowd = cityNow.path("crowd");
        String areaName = cityNow.path("areaName").textValue();
        String congestionLevel = crowd.path("level").textValue();
        // 측정 지역 밖이면 둘 다 null
        if (areaName == null || congestionLevel == null) {
            return Optional.empty();
        }
        JsonNode weather = cityNow.path("weather");
        return Optional.of(new RealtimeAreaInfo(
                areaName,
                cityNow.path("distanceMeters").asInt(),
                congestionLevel,
                crowd.path("message").textValue(),
                CityDataClient.parseResponseTime(crowd.path("measuredAt").asText("")),
                CityDataClient.parseTemperature(weather.path("temperature").asText("")),
                weather.path("precipitationMessage").textValue(),
                toForecasts(crowd.path("forecasts")),
                RealtimeDataSource.LIVE));
    }

    // 시각이나 단계가 빠진 예측은 제외
    private static List<CongestionForecast> toForecasts(JsonNode forecastNodes) {
        List<CongestionForecast> forecasts = new ArrayList<>();
        forecastNodes.forEach(forecastNode -> {
            OffsetDateTime forecastTime = CityDataClient.parseResponseTime(forecastNode.path("time").asText(""));
            String level = forecastNode.path("level").textValue();
            if (forecastTime != null && level != null) {
                forecasts.add(new CongestionForecast(forecastTime, level));
            }
        });
        return forecasts;
    }
}
