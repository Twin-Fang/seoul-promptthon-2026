package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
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
    // address, phone, openingHours: 없으면 null
    // displayName: 화면 언어로 번역한 이름 "번역 (한국어 이름)" (없으면 null, name은 다른 응답과 맞출 때 쓰는 원문)
    public record NearbyFacility(String type, String name, String displayName, int walkMinutes, int distanceMeters,
            String address, String phone, String openingHours, FacilityAttributes attributes,
            // 데이터 서버 원본 (화면의 "전체 데이터")
            JsonNode raw) {
    }

    // 시설 종류마다 일부만 채움 (lines 외 해당 없는 값은 null)
    public record FacilityAttributes(List<String> lines, String stopNumber, Integer availableBikes,
            Integer totalRacks, Boolean isFree, Boolean accessible, Boolean indoor, String placement, String level) {
    }

    // venue: 행사·프로그램이 열리는 곳 이름 (이 둘의 address 는 자치구뿐인 경우가 있음)
    // imageUrl: 출처가 준 https 사진 주소 (없으면 null), subcategory: 표시용 분류명(코드는 변환, 모르는 코드는 null), isFree: 요금 정보가 없으면 null
    public record NearbyPlace(
            String id, String title, String address, String venue, Integer walkMinutes,
            String imageUrl, String subcategory, Boolean isFree,
            // 상세 창 값 (없으면 null). source: tourApi, seoulCulturalEvent, seoulReservation
            String source, String homepage, String startsOn, String endsOn,
            String priceText, String openingHours, String summary,
            // 데이터 서버 원본 (화면의 "전체 데이터")
            JsonNode raw) {
    }
}
