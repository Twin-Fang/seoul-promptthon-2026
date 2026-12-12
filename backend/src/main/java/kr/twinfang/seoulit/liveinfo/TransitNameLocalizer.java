package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.nearby.NearbyNameLocalizer;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 교통 응답의 이름에 화면 언어 이름 추가: 버스 정류장·따릉이·주차장은 displayName "번역 이름 (한국어 이름)", 지하철 도착은 displayStation
 * 정류장 등은 저장된 번역만 쓰고 없으면 뒤에서 채움 (실시간 응답을 늦추지 않음), 역 이름은 최대 대기 안에 번역, 원래 값은 그대로
 */
@Component
@RequiredArgsConstructor
public class TransitNameLocalizer {

    private static final String SUBWAY_ARRIVALS_FIELD = "subwayArrivals";
    private static final List<String> NAMED_LIST_FIELDS = List.of("busStops", "bikeStations", "parkingLots");

    private final NearbyNameLocalizer nearbyNameLocalizer;

    /**
     * 교통 응답 > displayName을 붙인 사본 (한국어 화면·값 없음은 원본 그대로)
     */
    public JsonNode localize(JsonNode transit, String language) {
        if (transit == null || !transit.isObject() || VisitSeoulLanguages.KOREAN.equals(language)) {
            return transit;
        }
        List<String> koreanNames = new ArrayList<>();
        NAMED_LIST_FIELDS.forEach(fieldName -> transit.path(fieldName)
                .forEach(item -> koreanNames.add(item.path("name").asText(""))));
        Map<String, String> displayNameByKoreanName = nearbyNameLocalizer.localizeNames(koreanNames, language);
        List<String> koreanStationNames = new ArrayList<>();
        transit.path(SUBWAY_ARRIVALS_FIELD).forEach(arrival -> koreanStationNames.add(arrival.path("station").asText("")));
        Map<String, String> displayStationByKoreanName =
                nearbyNameLocalizer.translateStationNames(koreanStationNames, language);
        if (displayNameByKoreanName.isEmpty() && displayStationByKoreanName.isEmpty()) {
            return transit;
        }
        // 보관된 원본을 바꾸지 않도록 사본에만 추가
        ObjectNode copy = transit.deepCopy();
        NAMED_LIST_FIELDS.forEach(fieldName -> copy.path(fieldName).forEach(item -> {
            String displayName = displayNameByKoreanName.get(item.path("name").asText(""));
            if (displayName != null && item instanceof ObjectNode itemNode) {
                itemNode.put("displayName", displayName);
            }
        }));
        copy.path(SUBWAY_ARRIVALS_FIELD).forEach(arrival -> {
            String displayStation = displayStationByKoreanName.get(arrival.path("station").asText(""));
            if (displayStation != null && arrival instanceof ObjectNode arrivalNode) {
                arrivalNode.put("displayStation", displayStation);
            }
        });
        return copy;
    }
}
