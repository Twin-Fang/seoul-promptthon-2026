package kr.twinfang.seoulit.citydata;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.URI;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.config.SeoulitProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * 서울 실시간 도시데이터 호출: 지역 1곳의 혼잡·예측·날씨
 * 주소: http://openapi.seoul.go.kr:8088/{키}/json/citydata/1/5/{지역명}
 */
@Slf4j
@Component
public class CityDataClient {

    private static final String ENDPOINT_TEMPLATE = "http://openapi.seoul.go.kr:8088/{key}/json/citydata/1/5/{areaName}";
    private static final String OPERATION_NAME = "citydata";
    // 열린데이터광장 공개 샘플 키
    private static final String PUBLIC_SAMPLE_KEY = "sample";
    // 응답 시각 형식: 2026-11-25 15:10 (서울 시간)
    private static final DateTimeFormatter RESPONSE_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final int SNAPSHOT_RESULT_COUNT = 1;

    private final SeoulitProperties seoulitProperties;
    private final RestClient restClient;

    public CityDataClient(SeoulitProperties seoulitProperties) {
        this.seoulitProperties = seoulitProperties;
        this.restClient = RestClientFactory.createRestClient(seoulitProperties.seoulOpenApi().timeoutSeconds());
    }

    public boolean isConfigured() {
        return seoulitProperties.seoulOpenApi().isConfigured();
    }

    /**
     * 지역 1곳 실시간 값 (실패하거나 응답에 지역이 없으면 빈 값)
     */
    public Optional<RealtimeAreaSnapshot> fetchAreaSnapshot(String areaName, CallTrace callTrace) {
        return fetchAreaSnapshot(seoulitProperties.seoulOpenApi().key(), areaName, callTrace);
    }

    /**
     * 공개 샘플 키로 조회 (어느 지역을 물어도 "광화문·덕수궁"만 돌려주므로 그 지역에만 사용)
     */
    public Optional<RealtimeAreaSnapshot> fetchAreaSnapshotWithSampleKey(String areaName, CallTrace callTrace) {
        return fetchAreaSnapshot(PUBLIC_SAMPLE_KEY, areaName, callTrace);
    }

    private Optional<RealtimeAreaSnapshot> fetchAreaSnapshot(String apiKey, String areaName, CallTrace callTrace) {
        URI requestUri = UriComponentsBuilder.fromUriString(ENDPOINT_TEMPLATE)
                .encode()
                .buildAndExpand(apiKey, areaName)
                .toUri();
        Stopwatch stopwatch = Stopwatch.start();
        try {
            JsonNode responseBody = restClient.get().uri(requestUri).retrieve().body(JsonNode.class);
            JsonNode cityData = responseBody == null ? null : responseBody.path("CITYDATA");
            if (cityData == null || !cityData.isObject()) {
                return recordFailure(callTrace, stopwatch, "no CITYDATA in response");
            }
            callTrace.add(CallRecord.createSucceeded(
                    PipelineStep.S6, CallTarget.CITYDATA, OPERATION_NAME, stopwatch.measureElapsedMilliseconds(),
                    SNAPSHOT_RESULT_COUNT));
            log.info("[citydata] succeeded : {}ms", stopwatch.measureElapsedMilliseconds());
            return Optional.of(toSnapshot(cityData));
        } catch (RestClientException exception) {
            // 주소에 키가 있어 예외 문구 대신 예외 종류만 남김
            return recordFailure(callTrace, stopwatch, exception.getClass().getSimpleName());
        }
    }

    private Optional<RealtimeAreaSnapshot> recordFailure(CallTrace callTrace, Stopwatch stopwatch, String reason) {
        callTrace.add(CallRecord.createFailed(
                PipelineStep.S6, CallTarget.CITYDATA, OPERATION_NAME, stopwatch.measureElapsedMilliseconds(), reason));
        log.warn("[citydata] failed : {}ms ({})", stopwatch.measureElapsedMilliseconds(), reason);
        return Optional.empty();
    }

    // 쓰는 값: LIVE_PPLTN_STTS[0](혼잡 단계·문구·시각·예측), WEATHER_STTS[0](기온·강수 문구)
    private RealtimeAreaSnapshot toSnapshot(JsonNode cityData) {
        JsonNode livePopulation = cityData.path("LIVE_PPLTN_STTS").path(0);
        JsonNode weather = cityData.path("WEATHER_STTS").path(0);
        JsonNode forecastNodes = livePopulation.has("FCST_PPLTN")
                ? livePopulation.path("FCST_PPLTN")
                : cityData.path("FCST_PPLTN");
        List<CongestionForecast> forecasts = new ArrayList<>();
        forecastNodes.forEach(forecastNode -> {
            OffsetDateTime forecastTime = parseResponseTime(forecastNode.path("FCST_TIME").asText(""));
            if (forecastTime != null) {
                forecasts.add(new CongestionForecast(forecastTime, readText(forecastNode, "FCST_CONGEST_LVL")));
            }
        });
        return new RealtimeAreaSnapshot(
                readText(livePopulation, "AREA_CONGEST_LVL"),
                readText(livePopulation, "AREA_CONGEST_MSG"),
                parseResponseTime(livePopulation.path("PPLTN_TIME").asText("")),
                parseTemperature(weather.path("TEMP").asText("")),
                readText(weather, "PCP_MSG"),
                forecasts);
    }

    // 서울 시간 "yyyy-MM-dd HH:mm" (형식이 다르면 null)
    static OffsetDateTime parseResponseTime(String responseTimeText) {
        try {
            return responseTimeText.isBlank()
                    ? null
                    : LocalDateTime.parse(responseTimeText.strip(), RESPONSE_TIME_FORMATTER)
                            .atZone(SeoulTime.ZONE_ID)
                            .toOffsetDateTime();
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    static Double parseTemperature(String temperatureText) {
        try {
            return temperatureText.isBlank() ? null : Double.valueOf(temperatureText.strip());
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private String readText(JsonNode node, String fieldName) {
        String text = node.path(fieldName).asText("");
        return text.isBlank() ? null : text;
    }
}
