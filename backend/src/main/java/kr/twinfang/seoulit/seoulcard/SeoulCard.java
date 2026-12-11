package kr.twinfang.seoulit.seoulcard;

/**
 * 서울 소식 카드 1장 (startsOn, endsOn은 YYYY-MM-DD, websiteUrl은 http(s)만, 없는 값은 null)
 */
public record SeoulCard(
        SeoulCardType type,
        String name,
        String startsOn,
        String endsOn,
        String venue,
        String summary,
        String imageUrl,
        String websiteUrl) {
}
