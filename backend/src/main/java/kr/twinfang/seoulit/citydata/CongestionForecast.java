package kr.twinfang.seoulit.citydata;

import java.time.OffsetDateTime;

/**
 * 혼잡 예측 1건: 시각과 혼잡 단계
 */
public record CongestionForecast(OffsetDateTime time, String congestionLevel) {
}
