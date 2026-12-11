package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.Locale;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 지금 상황 안내 입력: get_city_now 응답 > 모델에 보낼 측정값(JSON)과 보관 키
 * 혼잡 단계·인구 범위·기온·강수·대기질 값만 전달 (서울시 안내 원문·행사·좌표는 보내지 않음)
 */
final class NowGuideInputBuilder {

    private static final String CITY_NOW_OPENING_TAG = "<city_now>";
    private static final String CITY_NOW_CLOSING_TAG = "</city_now>";
    private static final String MISSING_TIME = "-";

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private NowGuideInputBuilder() {
    }

    /**
     * 화면 언어 정리: 지원하는 9개 언어 이외는 en
     */
    static String toGuideLanguage(String requestedLanguage) {
        return VisitSeoulLanguages.findSupportedLanguage(requestedLanguage).orElse(VisitSeoulLanguages.ENGLISH);
    }

    /**
     * 안내를 만들 측정값이 있는지 (혼잡·날씨·대기질 중 하나라도)
     */
    static boolean hasGuideSource(JsonNode cityNow) {
        return "ok".equals(cityNow.path("status").asText())
                && (cityNow.path("crowd").hasNonNull("level")
                        || cityNow.path("weather").hasNonNull("temperature")
                        || cityNow.path("air").hasNonNull("grade"));
    }

    /**
     * 보관 키: 언어 + 지역 + 카드별 측정 시각 (같은 측정이면 모델을 다시 부르지 않음)
     */
    static String buildCacheKey(JsonNode cityNow, String language) {
        return String.format(Locale.ROOT, "now-guide:%s:%s:%s|%s|%s",
                language,
                cityNow.path("areaName").asText(MISSING_TIME),
                cityNow.path("crowd").path("measuredAt").asText(MISSING_TIME),
                cityNow.path("weather").path("observedAt").asText(MISSING_TIME),
                cityNow.path("air").path("measuredAt").asText(MISSING_TIME));
    }

    /**
     * 모델 사용자 메시지: <city_now> JSON </city_now> (없는 값은 키째 생략)
     */
    static String buildUserMessage(JsonNode cityNow, String language) {
        ObjectNode input = OBJECT_MAPPER.createObjectNode();
        input.put("language", language);
        input.put("languageName", VisitSeoulLanguages.toEnglishName(language));
        copyText(input, "area", cityNow.path("areaName"));
        JsonNode crowd = cityNow.path("crowd");
        ObjectNode crowdInput = OBJECT_MAPPER.createObjectNode();
        copyText(crowdInput, "level", crowd.path("level"));
        copyText(crowdInput, "populationMinimum", crowd.path("populationMinimum"));
        copyText(crowdInput, "populationMaximum", crowd.path("populationMaximum"));
        putIfNotEmpty(input, "crowd", crowdInput);
        JsonNode weather = cityNow.path("weather");
        ObjectNode weatherInput = OBJECT_MAPPER.createObjectNode();
        copyText(weatherInput, "temperatureCelsius", weather.path("temperature"));
        copyText(weatherInput, "minimumTemperatureCelsius", weather.path("minimumTemperature"));
        copyText(weatherInput, "maximumTemperatureCelsius", weather.path("maximumTemperature"));
        copyText(weatherInput, "precipitationMessage", weather.path("precipitationMessage"));
        putIfNotEmpty(input, "weather", weatherInput);
        JsonNode air = cityNow.path("air");
        ObjectNode airInput = OBJECT_MAPPER.createObjectNode();
        copyText(airInput, "grade", air.path("grade"));
        copyText(airInput, "fineDustMicrograms", air.path("pm25"));
        copyText(airInput, "coarseDustMicrograms", air.path("pm10"));
        putIfNotEmpty(input, "air", airInput);
        return CITY_NOW_OPENING_TAG + "\n" + input + "\n" + CITY_NOW_CLOSING_TAG;
    }

    private static void copyText(ObjectNode target, String fieldName, JsonNode source) {
        if (source.isValueNode() && !source.isNull() && !source.asText().isBlank()) {
            target.put(fieldName, source.asText().strip());
        }
    }

    private static void putIfNotEmpty(ObjectNode target, String fieldName, ObjectNode value) {
        if (!value.isEmpty()) {
            target.set(fieldName, value);
        }
    }
}
