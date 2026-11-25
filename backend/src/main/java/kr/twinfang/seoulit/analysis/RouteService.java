package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.OrderedRoutePoint;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.RoutePoint;
import kr.twinfang.seoulit.analysis.RouteResponse.RouteStop;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import kr.twinfang.seoulit.citydata.CongestionLevel;
import kr.twinfang.seoulit.citydata.RealtimeAreaInfo;
import kr.twinfang.seoulit.citydata.RealtimeAreaService;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 코스로 묶기: 대조된 장소 조회 > 가까운 순 정렬 > 혼잡 예측이 가장 낮은 시각 제안
 */
@Service
@RequiredArgsConstructor
public class RouteService {

    // 방문 시각 제안 범위 (시, Asia/Seoul): 밤·새벽 시각 제안 방지
    private static final int VISITING_START_HOUR = 9;
    private static final int VISITING_END_HOUR = 20;

    private static final int MINIMUM_STOP_COUNT = 2;
    private static final String KOREAN_UI_LANGUAGE = "ko";
    private static final String MESSAGE_ANALYSIS_ID_REQUIRED = "analysisId is required.";
    private static final String MESSAGE_NOT_ENOUGH_PLACES =
            "A route needs at least two places verified with official data.";

    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final RouteOrderPlanner routeOrderPlanner;
    private final RealtimeAreaService realtimeAreaService;
    private final CallLogRecorder callLogRecorder;

    /**
     * 분석 1건의 코스 계획
     */
    public RouteResponse planRoute(RouteRequest routeRequest) {
        Analysis analysis = findAnalysis(routeRequest);
        List<RoutePoint> routePoints = findRoutePoints(analysis);
        if (routePoints.size() < MINIMUM_STOP_COUNT) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_NOT_ENOUGH_PLACES);
        }
        List<OrderedRoutePoint> orderedRoutePoints = routeOrderPlanner.orderByNearestNeighbor(routePoints);
        CallTrace callTrace = new CallTrace();
        List<RouteStop> routeStops = new ArrayList<>();
        for (int stopIndex = 0; stopIndex < orderedRoutePoints.size(); stopIndex++) {
            routeStops.add(toRouteStop(stopIndex + 1, orderedRoutePoints.get(stopIndex), callTrace));
        }
        callLogRecorder.saveTrace(callTrace, analysis.getId());
        int totalDistanceMeters =
                routeStops.stream().mapToInt(RouteStop::distanceFromPreviousMeters).sum();
        return new RouteResponse(
                routeStops,
                totalDistanceMeters,
                MapLinkBuilder.buildDirectionsUrl(routeStops.stream()
                        .map(routeStop -> new MapLinkBuilder.Coordinate(routeStop.latitude(), routeStop.longitude()))
                        .toList()));
    }

    private Analysis findAnalysis(RouteRequest routeRequest) {
        if (routeRequest == null || routeRequest.analysisId() == null) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_ANALYSIS_ID_REQUIRED);
        }
        return analysisRepository.findById(routeRequest.analysisId())
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND));
    }

    // 대조됐고 좌표가 있는 장소만, 같은 공식 장소는 1번만
    private List<RoutePoint> findRoutePoints(Analysis analysis) {
        Map<Long, RoutePoint> routePointByOfficialPlaceId = new LinkedHashMap<>();
        for (PlaceMention placeMention :
                placeMentionRepository.findByAnalysisIdWithOfficialPlace(analysis.getId())) {
            OfficialPlace officialPlace = placeMention.getOfficialPlace();
            if (officialPlace == null || !officialPlace.hasCoordinates()) {
                continue;
            }
            routePointByOfficialPlaceId.putIfAbsent(officialPlace.getId(), new RoutePoint(
                    placeMention.getId(),
                    chooseDisplayName(officialPlace, placeMention, analysis.getUiLanguage()),
                    officialPlace.getLatitude(),
                    officialPlace.getLongitude()));
        }
        return List.copyOf(routePointByOfficialPlaceId.values());
    }

    // 화면 언어의 공식 제목 > 다른 언어의 공식 제목 > 추출 원문
    private String chooseDisplayName(OfficialPlace officialPlace, PlaceMention placeMention, String uiLanguage) {
        boolean isKoreanUi = KOREAN_UI_LANGUAGE.equals(uiLanguage);
        String preferredTitle = isKoreanUi ? officialPlace.getTitleKo() : officialPlace.getTitleEn();
        String alternativeTitle = isKoreanUi ? officialPlace.getTitleEn() : officialPlace.getTitleKo();
        if (preferredTitle != null) {
            return preferredTitle;
        }
        return alternativeTitle != null ? alternativeTitle : placeMention.getNameOriginal();
    }

    private RouteStop toRouteStop(int order, OrderedRoutePoint orderedRoutePoint, CallTrace callTrace) {
        RoutePoint routePoint = orderedRoutePoint.routePoint();
        RealtimeAreaInfo realtimeAreaInfo = realtimeAreaService
                .findRealtimeArea(routePoint.latitude(), routePoint.longitude(), callTrace)
                .realtime();
        Optional<CongestionForecast> quietestForecast = realtimeAreaInfo == null
                ? Optional.empty()
                : findQuietestForecast(realtimeAreaInfo.forecasts());
        return new RouteStop(
                order,
                routePoint.placeMentionId(),
                routePoint.displayName(),
                routePoint.latitude(),
                routePoint.longitude(),
                orderedRoutePoint.distanceFromPreviousMeters(),
                quietestForecast.map(CongestionForecast::time).orElse(null),
                quietestForecast.map(CongestionForecast::congestionLevel).orElse(null));
    }

    /**
     * 예측 목록 > 방문 시간대(09~20시) 안에서 혼잡 단계가 가장 낮은 것 중 가장 이른 시각
     * 방문 시간대 예측이 없으면 전체 예측에서 고름
     */
    Optional<CongestionForecast> findQuietestForecast(List<CongestionForecast> forecasts) {
        List<CongestionForecast> visitingHourForecasts = forecasts.stream()
                .filter(RouteService::isWithinVisitingHours)
                .toList();
        List<CongestionForecast> candidateForecasts = visitingHourForecasts.isEmpty() ? forecasts : visitingHourForecasts;
        return candidateForecasts.stream()
                .min(Comparator.comparingInt(
                                (CongestionForecast forecast) -> CongestionLevel.toRank(forecast.congestionLevel()))
                        .thenComparing(CongestionForecast::time));
    }

    private static boolean isWithinVisitingHours(CongestionForecast forecast) {
        int hourOfDay = forecast.time().getHour();
        return hourOfDay >= VISITING_START_HOUR && hourOfDay <= VISITING_END_HOUR;
    }
}
