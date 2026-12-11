package kr.twinfang.seoulit.nearby;

import java.util.List;

/**
 * 장소 주변 정보: 시설, 맛집, 행사, 가볼 만한 곳, 체험 프로그램 (조회에 실패한 묶음은 빈 목록)
 */
public record NearbyResponse(
        List<NearbyFacility> facilities,
        List<NearbyPlace> restaurants,
        List<NearbyPlace> events,
        List<NearbyPlace> attractions,
        List<NearbyPlace> programs) {

    // type: subway, bus, bike, toilet, touristInformation
    public record NearbyFacility(String type, String name, int walkMinutes, int distanceMeters) {
    }

    // venue: 행사·프로그램이 열리는 곳 이름 (이 둘의 address 는 자치구뿐인 경우가 있음)
    // imageUrl: 출처가 준 https 사진 주소 (없으면 null), subcategory: 원본 분류명(한국어), isFree: 요금 정보가 없으면 null
    public record NearbyPlace(
            String id, String title, String address, String venue, Integer walkMinutes,
            String imageUrl, String subcategory, Boolean isFree,
            // 상세 창 값 (없으면 null). source: tourApi, seoulCulturalEvent, seoulReservation
            String source, String homepage, String startsOn, String endsOn,
            String priceText, String openingHours, String summary) {
    }
}
