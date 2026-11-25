package kr.twinfang.seoulit.analysis;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 코스 응답 (DEV-SPEC 6.2): 방문 순서와 전체 이동 거리
 */
public record RouteResponse(List<RouteStop> stops, int totalDistanceMeters) {

    /**
     * 경유지 1곳 (suggestedVisitTime: 예측 중 혼잡이 가장 낮은 가장 이른 시각, 예측 없으면 null)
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
