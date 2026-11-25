package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import kr.twinfang.seoulit.common.GeoDistanceCalculator;
import org.springframework.stereotype.Component;

/**
 * 코스 정렬: 첫 장소에서 출발해 가장 가까운 다음 장소를 차례로 선택
 */
@Component
public class RouteOrderPlanner {

    /**
     * 정렬 대상 1곳
     */
    public record RoutePoint(Long placeMentionId, String displayName, double latitude, double longitude) {
    }

    /**
     * 정렬된 1곳과 직전 장소에서의 거리 (첫 장소는 0)
     */
    public record OrderedRoutePoint(RoutePoint routePoint, int distanceFromPreviousMeters) {
    }

    public List<OrderedRoutePoint> orderByNearestNeighbor(List<RoutePoint> routePoints) {
        List<OrderedRoutePoint> orderedRoutePoints = new ArrayList<>();
        if (routePoints.isEmpty()) {
            return orderedRoutePoints;
        }
        List<RoutePoint> remainingRoutePoints = new ArrayList<>(routePoints);
        RoutePoint currentRoutePoint = remainingRoutePoints.remove(0);
        orderedRoutePoints.add(new OrderedRoutePoint(currentRoutePoint, 0));
        while (!remainingRoutePoints.isEmpty()) {
            RoutePoint previousRoutePoint = currentRoutePoint;
            currentRoutePoint = remainingRoutePoints.stream()
                    .min(Comparator.comparingDouble(
                            candidatePoint -> calculateDistanceMeters(previousRoutePoint, candidatePoint)))
                    .orElseThrow();
            remainingRoutePoints.remove(currentRoutePoint);
            orderedRoutePoints.add(new OrderedRoutePoint(
                    currentRoutePoint, (int) Math.round(calculateDistanceMeters(previousRoutePoint, currentRoutePoint))));
        }
        return orderedRoutePoints;
    }

    private double calculateDistanceMeters(RoutePoint startPoint, RoutePoint endPoint) {
        return GeoDistanceCalculator.calculateDistanceMeters(
                startPoint.latitude(), startPoint.longitude(), endPoint.latitude(), endPoint.longitude());
    }
}
