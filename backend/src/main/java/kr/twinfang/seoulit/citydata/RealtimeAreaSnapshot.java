package kr.twinfang.seoulit.citydata;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 지역 1곳의 실시간 값 (citydata 응답에서 쓰는 칸만)
 */
public record RealtimeAreaSnapshot(
        String congestionLevel,
        String congestionMessage,
        OffsetDateTime measuredAt,
        Double temperatureCelsius,
        String precipitationMessage,
        List<CongestionForecast> forecasts) {
}
