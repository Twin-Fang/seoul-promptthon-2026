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
 * 교통 응답의 버스 정류장·따릉이 대여소·주차장 이름에 displayName 추가: "번역 이름 (한국어 이름)"
 * 저장된 번역만 쓰고 없으면 추가하지 않음 (실시간 응답을 늦추지 않음, 번역은 뒤에서 채움), name은 그대로
 */
@Component
@RequiredArgsConstructor
public class TransitNameLocalizer {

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
        if (displayNameByKoreanName.isEmpty()) {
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
        return copy;
    }
}
