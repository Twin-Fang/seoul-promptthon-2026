package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.placelanguage.PlaceTermTranslations;
import kr.twinfang.seoulit.placelanguage.SubwayInfoStationNames;

/**
 * 공식 장소 정보 1건(특정 언어판): 장소 카드의 official 칸
 * 값의 원천: get_place 결과(DataServerResponseMapper 변환), 조회 실패 시 검색 색인 (설명 칸은 OfficialTextCleaner로 서식 흔적만 정리)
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
        OffsetDateTime sourceFetchedAt,
        // 상세에만 있는 값 (검색 색인 대체·예전 저장 결과는 null)
        OfficialPlaceExtras extras) {

    /**
     * 상세(변환된 형식) > 공식 장소 정보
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
                readFetchedAt(detail),
                OfficialPlaceExtras.fromJson(detail.path("extras")));
    }

    /**
     * 검색 색인의 후보 > 공식 장소 정보 (지하철·운영시간·누락 언어·동기화 시각은 색인에 없어 비움)
     */
    public static OfficialPlaceView fromCandidate(OfficialCandidate candidate) {
        return new OfficialPlaceView(
                candidate.contentId(),
                ContentIdParser.toBaseId(candidate.contentId()),
                candidate.title(),
                OfficialTextCleaner.clean(candidate.summary()),
                OfficialTextCleaner.clean(candidate.address()),
                null,
                null,
                candidate.latitude(),
                candidate.longitude(),
                candidate.language() == null ? List.of() : List.of(candidate.language()),
                List.of(),
                null,
                null);
    }

    /**
     * 지하철 안내의 노선 이름 > 화면 언어 (역 이름·나머지 값은 그대로)
     */
    public OfficialPlaceView withLocalizedSubwayInfo(String language) {
        return withLocalizedSubwayInfo(language, Map.of());
    }

    /**
     * 지하철 안내의 역 이름(번역한 이름이 있는 역만)·노선 이름 > 화면 언어 (나머지 값은 그대로)
     */
    public OfficialPlaceView withLocalizedSubwayInfo(String language, Map<String, String> translatedStationByKoreanName) {
        String stationLocalizedInfo = SubwayInfoStationNames.replaceStationNames(subwayInfo, translatedStationByKoreanName);
        return new OfficialPlaceView(
                contentId, baseId, title, summary, address, PlaceTermTranslations.toSubwayInfoText(stationLocalizedInfo, language),
                operatingHours, latitude, longitude, availableLanguages, missingLanguages, sourceFetchedAt, extras);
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
