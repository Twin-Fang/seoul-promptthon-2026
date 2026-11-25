package kr.twinfang.seoulit.analysis;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 코스 응답 (DEV-SPEC 6.2, 11.10, 12.11): 방문 순서, 전체 이동 거리, 구글 지도 길찾기 링크, 제안 시각 안내 코드
 * visitTimeNote: 화면이 자기 언어 문장으로 바꾸는 코드 (제안 시각이 하나도 없으면 null)
 */
public record RouteResponse(
        List<RouteStop> stops, int totalDistanceMeters, String googleMapsDirectionsUrl, String visitTimeNote) {

    // 제안 시각은 혼잡 예측만 반영 (운영 시간 미반영)
    public static final String VISIT_TIME_NOTE_CROWD_FORECAST_ONLY = "CROWD_FORECAST_ONLY";
    // 위와 같고, 예측이 예시 값(DEMO)
    public static final String VISIT_TIME_NOTE_SAMPLE_CROWD_FORECAST_ONLY = "SAMPLE_CROWD_FORECAST_ONLY";

    /**
     * 경유지 1곳 (suggestedVisitTime: 앞 경유지보다 1시간 이상 늦은 방문 시간대 시각, 제안 없으면 null)
     */
    public record RouteStop(
            int order,
            Long placeMentionId,
            String displayName,
            double latitude,
            double longitude,
            int distanceFromPreviousMeters,
            OffsetDateTime suggestedVisitTime,
            String suggestedCongestionLevel) {
    }
}
