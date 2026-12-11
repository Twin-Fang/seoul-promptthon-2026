package kr.twinfang.seoulit.seoulcard;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Comparator;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.common.SecureImageUrl;

/**
 * 데이터 서버 search_places 결과 > 서울 소식 카드: 찾는 이름에 맞는 1건 고르기, 카드 형식 변환
 */
public final class SeoulCardMatcher {

    private SeoulCardMatcher() {
    }

    /**
     * 결과(items) 중 제목에 찾는 이름이 들어 있는 항목 (공백·대소문자 무시): 제목이 같은 것, 없으면 제목이 가장 짧은 것
     * 이름과 관련 없는 결과뿐이면 빈 값
     */
    public static Optional<JsonNode> pickMatch(JsonNode searchResult, String searchName) {
        String normalizedName = normalize(searchName);
        return StreamSupport.stream(searchResult.path("items").spliterator(), false)
                .filter(item -> normalize(item.path("title").asText()).contains(normalizedName))
                .min(Comparator
                        .comparing((JsonNode item) -> !normalize(item.path("title").asText()).equals(normalizedName))
                        .thenComparingInt(item -> normalize(item.path("title").asText()).length()));
    }

    /**
     * 고른 항목 > 카드 (이름은 표시 이름, 장소는 venue, 없으면 address, 사진은 https만, 링크는 http(s)만)
     */
    public static SeoulCard toCard(JsonNode item, SeoulCardType type, String displayName) {
        JsonNode period = item.path("period");
        String venue = readText(item, "venue");
        return new SeoulCard(
                type,
                displayName,
                readText(period, "startsOn"),
                readText(period, "endsOn"),
                venue != null ? venue : readText(item, "address"),
                readText(item, "summary"),
                SecureImageUrl.from(readText(item, "imageUrl")),
                toWebsiteUrl(firstText(readText(item, "homepage"), readText(item, "url"))));
    }

    // 데이터 서버는 homepage로 주고, 없으면 url
    private static String firstText(String first, String second) {
        return first != null ? first : second;
    }

    // 눌러서 열 주소: http(s)만 허용 (javascript: 같은 형식 차단)
    private static String toWebsiteUrl(String url) {
        if (url == null) {
            return null;
        }
        return url.startsWith("https://") || url.startsWith("http://") ? url : null;
    }

    private static String normalize(String text) {
        return text.replaceAll("\\s+", "").toLowerCase(Locale.ROOT);
    }

    // 없거나 null이거나 빈 값이면 null
    private static String readText(JsonNode node, String fieldName) {
        String text = node.path(fieldName).textValue();
        return text == null || text.isBlank() ? null : text;
    }
}
