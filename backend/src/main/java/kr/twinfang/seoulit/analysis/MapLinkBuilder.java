package kr.twinfang.seoulit.analysis;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 지도 링크 만들기 한 곳: 장소별 링크 3개(구글·네이버·카카오), 코스 길찾기 링크
 * 공식 좌표·제목만 사용 (영상 글에서 온 값은 넣지 않음)
 */
public final class MapLinkBuilder {

    private static final String GOOGLE_MAPS_SEARCH_PREFIX = "https://www.google.com/maps/search/?api=1&query=";
    private static final String NAVER_MAP_SEARCH_PREFIX = "https://map.naver.com/p/search/";
    private static final String KAKAO_MAP_LINK_PREFIX = "https://map.kakao.com/link/map/";
    private static final String GOOGLE_MAPS_DIRECTIONS_PREFIX = "https://www.google.com/maps/dir/?api=1";
    private static final String TRAVEL_MODE = "transit";
    private static final String ENCODED_COMMA = "%2C";
    private static final String ENCODED_WAYPOINT_DELIMITER = "%7C";
    private static final int MINIMUM_DIRECTION_POINT_COUNT = 2;

    private MapLinkBuilder() {
    }

    /**
     * 장소 1곳의 지도 링크 3개 (네이버는 한국어 제목 우선, 좌표가 없으면 null)
     */
    public static MapLinks buildPlaceLinks(String koreanTitle, String title, Double latitude, Double longitude) {
        if (latitude == null || longitude == null) {
            return null;
        }
        String displayTitle = hasText(title) ? title : koreanTitle;
        String naverSearchTitle = hasText(koreanTitle) ? koreanTitle : title;
        if (!hasText(displayTitle)) {
            return null;
        }
        return new MapLinks(
                GOOGLE_MAPS_SEARCH_PREFIX + latitude + "," + longitude,
                NAVER_MAP_SEARCH_PREFIX + encodePathSegment(naverSearchTitle),
                // 카카오 링크는 쉼표로 이름·좌표를 나누므로 이름 안의 쉼표는 공백으로
                KAKAO_MAP_LINK_PREFIX + encodePathSegment(displayTitle.replace(",", " ")) + "," + latitude + ","
                        + longitude);
    }

    /**
     * 방문 순서대로의 좌표 > 구글 지도 대중교통 길찾기 링크 (2곳 미만이면 null)
     * 형태: origin=첫 곳 & destination=마지막 곳 & waypoints=중간 곳들(| 구분)
     */
    public static String buildDirectionsUrl(List<Coordinate> orderedCoordinates) {
        if (orderedCoordinates == null || orderedCoordinates.size() < MINIMUM_DIRECTION_POINT_COUNT) {
            return null;
        }
        Coordinate origin = orderedCoordinates.get(0);
        Coordinate destination = orderedCoordinates.get(orderedCoordinates.size() - 1);
        StringBuilder directionsUrl = new StringBuilder(GOOGLE_MAPS_DIRECTIONS_PREFIX)
                .append("&origin=").append(encodeCoordinate(origin))
                .append("&destination=").append(encodeCoordinate(destination));
        List<Coordinate> waypoints = orderedCoordinates.subList(1, orderedCoordinates.size() - 1);
        if (!waypoints.isEmpty()) {
            directionsUrl.append("&waypoints=").append(waypoints.stream()
                    .map(MapLinkBuilder::encodeCoordinate)
                    .collect(Collectors.joining(ENCODED_WAYPOINT_DELIMITER)));
        }
        return directionsUrl.append("&travelmode=").append(TRAVEL_MODE).toString();
    }

    // 경로 조각 인코딩: 공백은 + 대신 %20
    static String encodePathSegment(String text) {
        return URLEncoder.encode(text, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static String encodeCoordinate(Coordinate coordinate) {
        return coordinate.latitude() + ENCODED_COMMA + coordinate.longitude();
    }

    private static boolean hasText(String text) {
        return text != null && !text.isBlank();
    }

    public record Coordinate(double latitude, double longitude) {
    }

    /**
     * 장소 카드의 mapLinks 칸
     */
    public record MapLinks(String googleMaps, String naverMap, String kakaoMap) {
    }
}
