package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;

/**
 * 주변 장소 1곳의 추가 정보 (없는 값은 null·빈 목록, 조회 실패도 같음)
 */
public record NearbyDetailResponse(
        String summary, String closedDays, String phone, String audience, String reservationStatus,
        List<Station> subway, Accessibility accessibility,
        // get_place 원본 (화면의 "전체 데이터")
        JsonNode raw) {

    public record Station(String name, List<String> lines, int distanceMeters, int walkMinutes) {
    }

    public record Accessibility(
            String wheelchair, String elevator, String restroom, String parking,
            String route, String stroller, String lactationRoom) {
    }
}
