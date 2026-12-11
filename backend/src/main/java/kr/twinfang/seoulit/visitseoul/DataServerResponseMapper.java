package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 데이터 서버 응답 > BE 형식 변환: 장소 상세, 장소 대조, 데이터 상태
 * 상세는 기존 형식으로 바꿔 OfficialPlaceView와 저장된 캐시를 그대로 사용
 */
@Component
@RequiredArgsConstructor
public class DataServerResponseMapper {

    // match_place status: 관광 데이터로 확정 (places[0])
    private static final String STATUS_OFFICIAL = "official";
    // match_place status: 음식점·카페 인허가로 확정 (businesses[0])
    private static final String STATUS_PUBLIC_DATA = "publicData";
    // match_place status: 카카오 지도에서만 확인 (mapPlaces[0])
    private static final String STATUS_MAP_DATA = "mapData";
    // matchType: 의미 유사도 후보
    private static final String MATCH_TYPE_SEMANTIC = "semantic";

    private final ObjectMapper objectMapper;

    /**
     * get_place 결과 > {id, baseId, categoryGroup, title, summary, location, operating, langCids, fetchedAt}
     */
    public JsonNode toDetail(JsonNode placeDetail) {
        String contentId = placeDetail.path("id").asText("");
        ObjectNode detail = objectMapper.createObjectNode();
        detail.put("id", contentId);
        // 데이터 서버 ID는 언어와 무관
        detail.put("baseId", contentId);
        detail.put("categoryGroup", readText(placeDetail, "category"));
        detail.put("title", readText(placeDetail, "title"));
        detail.put("summary", readText(placeDetail, "summary"));
        ObjectNode location = detail.putObject("location");
        location.put("address", readText(placeDetail, "address"));
        location.set("lat", placeDetail.path("location").path("latitude").deepCopy());
        location.set("lng", placeDetail.path("location").path("longitude").deepCopy());
        location.put("subwayInfo", describeSubwayStations(placeDetail.path("subway")));
        detail.putObject("operating").put("hours", readText(placeDetail, "openingHours"));
        // 화면 표시용 나머지 값 (get_place 원본)
        detail.set("extras", placeDetail.deepCopy());
        // 언어판마다 ID가 같음
        ObjectNode contentIdByLanguage = detail.putObject("langCids");
        placeDetail.path("availableLanguages")
                .forEach(language -> contentIdByLanguage.put(language.asText(), contentId));
        detail.put("fetchedAt", readText(placeDetail, "updatedAt"));
        return detail;
    }

    /**
     * match_place 결과 > 확정 ID, 후보 목록, 관광 데이터 밖에서 확인한 가게
     */
    public PlaceMatchAnswer toMatchAnswer(JsonNode matchContent) {
        List<PlaceMatchAnswer.Hit> hits = new ArrayList<>();
        matchContent.path("places").forEach(place -> hits.add(new PlaceMatchAnswer.Hit(
                toOfficialCandidate(place), MATCH_TYPE_SEMANTIC.equals(place.path("matchType").asText()))));
        boolean isConfirmed = STATUS_OFFICIAL.equals(matchContent.path("status").asText()) && !hits.isEmpty();
        return new PlaceMatchAnswer(isConfirmed ? hits.get(0).candidate().contentId() : null, hits,
                toLocatedPlace(matchContent), toVerifiedSources(matchContent), matchContent);
    }

    // 확인된 출처만 (matched false는 "없음"이 아니라 "확인 못 함")
    private List<String> toVerifiedSources(JsonNode matchContent) {
        return StreamSupport.stream(matchContent.path("verifications").spliterator(), false)
                .filter(verification -> verification.path("matched").asBoolean() && verification.hasNonNull("source"))
                .map(verification -> verification.get("source").asText())
                .toList();
    }

    // 확정 대상은 status가 가리키는 목록의 첫 번째 (official·unconfirmed는 null)
    private LocatedPlace toLocatedPlace(JsonNode matchContent) {
        String status = matchContent.path("status").asText();
        if (STATUS_PUBLIC_DATA.equals(status)) {
            return toLocatedPlace(status, matchContent.path("businesses").path(0), "businessType");
        }
        if (STATUS_MAP_DATA.equals(status)) {
            return toLocatedPlace(status, matchContent.path("mapPlaces").path(0), "category");
        }
        return null;
    }

    private LocatedPlace toLocatedPlace(String source, JsonNode place, String businessTypeFieldName) {
        if (!place.hasNonNull("name")) {
            return null;
        }
        JsonNode location = place.path("location");
        return new LocatedPlace(
                source,
                place.get("name").asText(),
                readText(place, businessTypeFieldName),
                readText(place, "address"),
                location.path("latitude").isNumber() ? location.path("latitude").asDouble() : null,
                location.path("longitude").isNumber() ? location.path("longitude").asDouble() : null,
                readText(place, "phone"),
                readText(place, "url"),
                readText(place, "licensedOn"));
    }

    /**
     * get_data_status 결과 > {lastSyncedAt, lastRunStatus, totalFetchedCount} (실패 건수는 제공되지 않음)
     */
    public JsonNode toSyncStatus(JsonNode dataStatus) {
        JsonNode counts = dataStatus.path("counts");
        ObjectNode syncStatus = objectMapper.createObjectNode();
        syncStatus.put("lastSyncedAt", readText(dataStatus, "lastSyncedAt"));
        syncStatus.put("lastRunStatus", readText(dataStatus, "lastRunStatus"));
        syncStatus.put("totalFetchedCount", counts.path("places").asLong(0)
                + counts.path("events").asLong(0) + counts.path("programs").asLong(0));
        return syncStatus;
    }

    private OfficialCandidate toOfficialCandidate(JsonNode place) {
        JsonNode location = place.path("location");
        String summary = readText(place, "summary");
        return new OfficialCandidate(
                place.path("id").asText(),
                readText(place, "language"),
                readText(place, "category"),
                place.path("title").asText(""),
                summary == null ? "" : summary,
                readText(place, "address"),
                location.path("latitude").isNumber() ? location.path("latitude").asDouble() : null,
                location.path("longitude").isNumber() ? location.path("longitude").asDouble() : null);
    }

    // 예: "종로5가 (1호선) 202m" 줄바꿈 연결 (역이 없으면 null)
    private String describeSubwayStations(JsonNode stations) {
        String description = StreamSupport.stream(stations.spliterator(), false)
                .map(this::describeSubwayStation)
                .collect(Collectors.joining("\n"));
        return description.isEmpty() ? null : description;
    }

    private String describeSubwayStation(JsonNode station) {
        String lines = StreamSupport.stream(station.path("lines").spliterator(), false)
                .map(JsonNode::asText)
                .collect(Collectors.joining(", "));
        return station.path("name").asText()
                + (lines.isEmpty() ? "" : " (" + lines + ")")
                + (station.path("distanceMeters").isNumber() ? " " + station.path("distanceMeters").asInt() + "m" : "");
    }

    // 응답의 null 값은 Java null
    private static String readText(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asText() : null;
    }
}
