package kr.twinfang.seoulit.citydata;

import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * 예시 혼잡 값 생성(DEMO): 지역 이름 + 시각으로만 정해짐 (같은 입력이면 항상 같은 값, 난수 없음)
 * 만드는 값 3개: 혼잡 단계, 12시간 예측, 기온
 */
@Component
public class DemoCongestionGenerator {

    public static final int FORECAST_HOUR_COUNT = 12;
    // 혼잡 단계 4개 (낮은 순)
    private static final List<String> CONGESTION_LEVELS = List.of("여유", "보통", "약간 붐빔", "붐빔");
    // 시각(0~23시)별 기본 혼잡 단계 번호: 새벽 여유, 점심·저녁 붐빔
    private static final int[] BASE_LEVEL_INDEX_BY_HOUR = {
        0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 2, 2, 2, 3, 3, 3, 2, 1, 1, 0
    };
    // 지역별 단계 보정 3가지: -1, 0, +1
    private static final int AREA_LEVEL_OFFSET_VARIANT_COUNT = 3;
    // 서울 월별 평균 기온 근사값 (1~12월, 섭씨)
    private static final double[] BASE_TEMPERATURE_BY_MONTH = {-2, 1, 6, 13, 18, 23, 25, 26, 21, 15, 8, 0};
    // 하루 기온 변화 폭 (15시에 +3도, 3시에 -3도)
    private static final double DAILY_TEMPERATURE_AMPLITUDE = 3.0;
    private static final int WARMEST_HOUR = 15;
    private static final int HOURS_PER_DAY = 24;
    // 지역별 기온 보정 5가지: -0.4 ~ +0.4도
    private static final int AREA_TEMPERATURE_OFFSET_VARIANT_COUNT = 5;
    private static final double AREA_TEMPERATURE_OFFSET_STEP = 0.2;
    private static final double TEMPERATURE_ROUNDING_FACTOR = 10.0;
    private static final String DEMO_CONGESTION_MESSAGE = "예시 데이터입니다. 실제 측정값이 아닙니다.";

    /**
     * 지역 1곳의 예시 값 (measuredAt: 현재 시각의 정시, 예측: 다음 정시부터 1시간 간격 12건)
     */
    public RealtimeAreaSnapshot generateSnapshot(String areaName, OffsetDateTime currentTime) {
        OffsetDateTime currentHour = currentTime.truncatedTo(ChronoUnit.HOURS);
        List<CongestionForecast> forecasts = new ArrayList<>();
        for (int hourOffset = 1; hourOffset <= FORECAST_HOUR_COUNT; hourOffset++) {
            OffsetDateTime forecastTime = currentHour.plusHours(hourOffset);
            forecasts.add(new CongestionForecast(forecastTime, chooseCongestionLevel(areaName, forecastTime.getHour())));
        }
        return new RealtimeAreaSnapshot(
                chooseCongestionLevel(areaName, currentHour.getHour()),
                DEMO_CONGESTION_MESSAGE,
                currentHour,
                calculateTemperature(areaName, currentHour),
                null,
                forecasts);
    }

    // 시각별 기본 단계 + 지역 보정(-1, 0, +1), 0~3 범위로 맞춤
    String chooseCongestionLevel(String areaName, int hourOfDay) {
        int areaLevelOffset = Math.floorMod(areaName.hashCode(), AREA_LEVEL_OFFSET_VARIANT_COUNT) - 1;
        int levelIndex = Math.max(0,
                Math.min(CONGESTION_LEVELS.size() - 1, BASE_LEVEL_INDEX_BY_HOUR[hourOfDay] + areaLevelOffset));
        return CONGESTION_LEVELS.get(levelIndex);
    }

    // 월 평균 + 하루 변화(코사인) + 지역 보정, 소수 첫째 자리
    private double calculateTemperature(String areaName, OffsetDateTime currentHour) {
        double monthlyBaseTemperature = BASE_TEMPERATURE_BY_MONTH[currentHour.getMonthValue() - 1];
        double dailyVariation = DAILY_TEMPERATURE_AMPLITUDE
                * Math.cos(2 * Math.PI * (currentHour.getHour() - WARMEST_HOUR) / HOURS_PER_DAY);
        double areaOffset = (Math.floorMod(areaName.hashCode(), AREA_TEMPERATURE_OFFSET_VARIANT_COUNT)
                        - AREA_TEMPERATURE_OFFSET_VARIANT_COUNT / 2)
                * AREA_TEMPERATURE_OFFSET_STEP;
        return Math.round((monthlyBaseTemperature + dailyVariation + areaOffset) * TEMPERATURE_ROUNDING_FACTOR)
                / TEMPERATURE_ROUNDING_FACTOR;
    }
}
