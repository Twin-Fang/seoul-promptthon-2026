package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.OrderedRoutePoint;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.RoutePoint;
import org.junit.jupiter.api.Test;

class RouteOrderPlannerTest {

    private static final RoutePoint GYEONGBOKGUNG = new RoutePoint(1L, "Gyeongbokgung", 37.5796, 126.9770);
    private static final RoutePoint SEOUL_TOWER = new RoutePoint(2L, "N Seoul Tower", 37.5512, 126.9882);
    private static final RoutePoint BUKCHON = new RoutePoint(3L, "Bukchon", 37.5826, 126.9836);
    private static final RoutePoint GWANGJANG_MARKET = new RoutePoint(4L, "Gwangjang Market", 37.5701, 126.9996);

    private final RouteOrderPlanner routeOrderPlanner = new RouteOrderPlanner();

    @Test
    void startsFromFirstPlaceAndVisitsNearestNext() {
        List<OrderedRoutePoint> orderedRoutePoints = routeOrderPlanner.orderByNearestNeighbor(
                List.of(GYEONGBOKGUNG, SEOUL_TOWER, BUKCHON, GWANGJANG_MARKET));

        assertThat(orderedRoutePoints)
                .extracting(orderedRoutePoint -> orderedRoutePoint.routePoint().displayName())
                .containsExactly("Gyeongbokgung", "Bukchon", "Gwangjang Market", "N Seoul Tower");
    }

    @Test
    void firstStopHasZeroDistanceAndOthersHavePositiveDistance() {
        List<OrderedRoutePoint> orderedRoutePoints =
                routeOrderPlanner.orderByNearestNeighbor(List.of(GYEONGBOKGUNG, BUKCHON));

        assertThat(orderedRoutePoints.get(0).distanceFromPreviousMeters()).isZero();
        assertThat(orderedRoutePoints.get(1).distanceFromPreviousMeters()).isBetween(500, 800);
    }

    @Test
    void returnsEmptyListForNoPlaces() {
        assertThat(routeOrderPlanner.orderByNearestNeighbor(List.of())).isEmpty();
    }
}
