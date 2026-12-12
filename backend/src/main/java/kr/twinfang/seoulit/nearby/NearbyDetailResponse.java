package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import kr.twinfang.seoulit.liveinfo.OpenStatusResponse;

/**
 * 주변 장소 1곳의 추가 정보 (없는 값은 null·빈 목록, 조회 실패도 같음)
 */
public record NearbyDetailResponse(
        String summary, String closedDays, String phone, String audience, String reservationStatus,
        List<Station> subway, Accessibility accessibility,
        // get_place 원본 (화면의 "전체 데이터")
        JsonNode raw,
        // 장소 기본 값 (조회 실패면 null): 상세 페이지가 raw 없이 그리는 값
        BasicPlace place,
        // AI 번역한 값이 하나라도 있는지 (화면의 "AI 번역" 표시)
        boolean isTranslated) {

    // categoryCode: restaurant, event, program, attraction 등 큰 분류 (없으면 null)
    // imageUrl: https 사진 주소, categoryName: 표시용 분류명, isFree: 요금 정보가 없으면 null
    // source: tourApi, seoulCulturalEvent, seoulReservation / 좌표·영업 상태: 없으면 null
    public record BasicPlace(
            String title, String imageUrl, String address, String venue, String categoryCode,
            String categoryName, Boolean isFree,
            String source, String homepage, String startsOn, String endsOn, String priceText, String openingHours,
            Double latitude, Double longitude, OpenStatusResponse.OpenStatus openStatus) {
    }

    public record Station(String name, List<String> lines, int distanceMeters, int walkMinutes) {
    }

    public record Accessibility(
            String wheelchair, String elevator, String restroom, String parking,
            String route, String stroller, String lactationRoom) {
    }
}
