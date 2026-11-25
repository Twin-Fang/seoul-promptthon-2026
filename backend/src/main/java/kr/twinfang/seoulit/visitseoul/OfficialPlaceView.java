package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import kr.twinfang.seoulit.common.SeoulTime;

/**
 * 공식 장소 정보 1건(특정 언어판): 장소 카드의 official 칸
 * 모든 값은 get_content_detail 원문에서만 가져옴 (설명 4칸은 OfficialTextCleaner로 서식 흔적만 정리)
 */
public record OfficialPlaceView(
        String contentId,
        String baseId,
        String title,
        String summary,
        String address,
        String subwayInfo,
        String operatingHours,
        Double latitude,
        Double longitude,
        List<String> availableLanguages,
        List<String> missingLanguages,
        OffsetDateTime sourceFetchedAt) {

    /**
     * get_content_detail의 results > 공식 장소 정보
     */
    public static OfficialPlaceView fromDetail(JsonNode detail) {
        JsonNode location = detail.path("location");
        List<String> availableLanguages = VisitSeoulLanguages.ALL_LANGUAGES.stream()
                .filter(language -> detail.path("langCids").hasNonNull(language))
                .toList();
        return new OfficialPlaceView(
                readText(detail, "id"),
                readText(detail, "baseId"),
                readText(detail, "title"),
                readDisplayText(detail, "summary"),
                readDisplayText(location, "address"),
                readDisplayText(location, "subwayInfo"),
                readDisplayText(detail.path("operating"), "hours"),
                readCoordinate(location, "lat"),
                readCoordinate(location, "lng"),
                availableLanguages,
                VisitSeoulLanguages.findMissingLanguages(availableLanguages),
                readFetchedAt(detail));
    }

    public boolean hasCoordinates() {
        return latitude != null && longitude != null;
    }

    private static String readText(JsonNode node, String fieldName) {
        String text = node.path(fieldName).asText("");
        return text.isBlank() ? null : text.strip();
    }

    // 화면에 그대로 보이는 설명 4칸: 요약, 주소, 지하철, 운영시간
    private static String readDisplayText(JsonNode node, String fieldName) {
        return OfficialTextCleaner.clean(readText(node, fieldName));
    }

    private static Double readCoordinate(JsonNode location, String fieldName) {
        return location.path(fieldName).isNumber() ? location.path(fieldName).asDouble() : null;
    }

    // fetchedAt: 2026-08-16T20:03:06.854Z > +09:00 시각
    private static OffsetDateTime readFetchedAt(JsonNode detail) {
        String fetchedAtText = detail.path("fetchedAt").asText("");
        try {
            return fetchedAtText.isBlank() ? null : SeoulTime.toOffsetDateTime(Instant.parse(fetchedAtText));
        } catch (DateTimeParseException exception) {
            return null;
        }
    }
}
