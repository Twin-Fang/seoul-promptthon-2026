package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.common.SecureImageUrl;

/**
 * 공식 장소의 추가 값: 사진, 연락처, 휴무, 요금, 기간, 편의시설, 다른 언어 이름 (없는 값은 null)
 */
public record OfficialPlaceExtras(
        String imageUrl,
        String homepage,
        String phone,
        String closedDays,
        String audience,
        String priceText,
        Boolean isFree,
        String startsOn,
        String endsOn,
        String venue,
        String reservationStatus,
        // 항목 이름 > 원문 (예: wheelchair > 대여 가능)
        Map<String, String> accessibility,
        List<LocalizedTitle> titles,
        // get_place 원본 전체
        JsonNode raw) {

    public record LocalizedTitle(String language, String title) {
    }

    /**
     * get_place 원본 > 추가 값 (원본이 없으면 null)
     */
    static OfficialPlaceExtras fromJson(JsonNode extras) {
        if (!extras.isObject()) {
            return null;
        }
        JsonNode price = extras.path("price");
        JsonNode period = extras.path("period");
        return new OfficialPlaceExtras(
                SecureImageUrl.from(readText(extras, "imageUrl")),
                readText(extras, "homepage"),
                readText(extras, "phone"),
                OfficialTextCleaner.clean(readText(extras, "closedDays")),
                OfficialTextCleaner.clean(readText(extras, "audience")),
                OfficialTextCleaner.clean(readText(price, "text")),
                price.path("isFree").isBoolean() ? price.path("isFree").asBoolean() : null,
                readText(period, "startsOn"),
                readText(period, "endsOn"),
                readText(extras, "venue"),
                readText(extras, "reservationStatus"),
                readAccessibility(extras.path("accessibility")),
                StreamSupport.stream(extras.path("titles").spliterator(), false)
                        .map(title -> new LocalizedTitle(readText(title, "language"), readText(title, "title")))
                        .toList(),
                extras);
    }

    /**
     * 화면 언어로 바꾼 글 > 사본 (휴무, 대상, 요금, 장소, 예약 상태 / 나머지 값은 그대로)
     */
    public OfficialPlaceExtras withLocalizedTexts(
            String localizedClosedDays, String localizedAudience, String localizedPriceText, String localizedVenue,
            String localizedReservationStatus) {
        return new OfficialPlaceExtras(
                imageUrl, homepage, phone, localizedClosedDays, localizedAudience, localizedPriceText, isFree,
                startsOn, endsOn, localizedVenue, localizedReservationStatus, accessibility, titles, raw);
    }

    private static Map<String, String> readAccessibility(JsonNode accessibility) {
        Map<String, String> textByName = new LinkedHashMap<>();
        accessibility.fieldNames().forEachRemaining(name -> {
            String text = readText(accessibility, name);
            if (text != null) {
                textByName.put(name, OfficialTextCleaner.clean(text));
            }
        });
        return textByName.isEmpty() ? null : textByName;
    }

    private static String readText(JsonNode node, String fieldName) {
        String text = node.path(fieldName).asText("");
        return node.path(fieldName).isNull() || text.isBlank() ? null : text.strip();
    }
}
