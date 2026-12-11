package kr.twinfang.seoulit.nearby;

import java.util.List;

/**
 * 장소 주변 정보: 시설, 맛집, 행사·체험 (조회에 실패한 묶음은 빈 목록)
 */
public record NearbyResponse(List<NearbyFacility> facilities, List<NearbyPlace> restaurants, List<NearbyPlace> events) {

    // type: subway, bus, bike, toilet
    public record NearbyFacility(String type, String name, int walkMinutes, int distanceMeters) {
    }

    public record NearbyPlace(String title, String address, Integer walkMinutes) {
    }
}
