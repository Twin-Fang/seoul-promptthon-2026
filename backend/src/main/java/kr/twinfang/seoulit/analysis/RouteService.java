package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.OrderedRoutePoint;
import kr.twinfang.seoulit.analysis.RouteOrderPlanner.RoutePoint;
import kr.twinfang.seoulit.analysis.RouteResponse.RouteStop;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.CongestionForecast;
import kr.twinfang.seoulit.citydata.RealtimeAreaInfo;
import kr.twinfang.seoulit.citydata.RealtimeDataSource;
import kr.twinfang.seoulit.citydata.RealtimeAreaService;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 코스로 묶기: 대조된 장소 조회 > 가까운 순 정렬 > 순서대로 늦어지는 방문 시각 제안(RouteVisitTimePlanner)
 */
@Service
@RequiredArgsConstructor
public class RouteService {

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
        List<RealtimeAreaInfo> realtimeAreaByStop = orderedRoutePoints.stream()
                .map(orderedRoutePoint -> findRealtimeArea(orderedRoutePoint.routePoint(), callTrace))
                .toList();
        List<CongestionForecast> suggestedForecastByStop = planVisitTimes(realtimeAreaByStop);
        List<RouteStop> routeStops = new ArrayList<>();
        for (int stopIndex = 0; stopIndex < orderedRoutePoints.size(); stopIndex++) {
            routeStops.add(toRouteStop(
                    stopIndex + 1, orderedRoutePoints.get(stopIndex), suggestedForecastByStop.get(stopIndex)));
        }
        callLogRecorder.saveTrace(callTrace, analysis.getId());
        int totalDistanceMeters =
                routeStops.stream().mapToInt(RouteStop::distanceFromPreviousMeters).sum();
        return new RouteResponse(
                routeStops,
                totalDistanceMeters,
                MapLinkBuilder.buildDirectionsUrl(routeStops.stream()
                        .map(routeStop -> new MapLinkBuilder.Coordinate(routeStop.latitude(), routeStop.longitude()))
                        .toList()),
                chooseVisitTimeNote(realtimeAreaByStop, suggestedForecastByStop));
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

    // 경유지 근처 지역의 실시간 정보 (없으면 null)
    private RealtimeAreaInfo findRealtimeArea(RoutePoint routePoint, CallTrace callTrace) {
        return realtimeAreaService
                .findRealtimeArea(routePoint.latitude(), routePoint.longitude(), callTrace)
                .realtime();
    }

    // 방문 시각 계획: 경유지별 예측(코스 순서) > 순서대로 늦어지는 제안 시각 (없는 경유지는 null)
    private List<CongestionForecast> planVisitTimes(List<RealtimeAreaInfo> realtimeAreaByStop) {
        return RouteVisitTimePlanner.planVisitTimes(realtimeAreaByStop.stream()
                .map(realtimeAreaInfo ->
                        realtimeAreaInfo == null ? List.<CongestionForecast>of() : realtimeAreaInfo.forecasts())
                .toList());
    }

    // 제안 시각 안내 코드: 제안이 없으면 null, 제안에 쓴 예측 중 예시 값이 있으면 SAMPLE_CROWD_FORECAST_ONLY
    private String chooseVisitTimeNote(
            List<RealtimeAreaInfo> realtimeAreaByStop, List<CongestionForecast> suggestedForecastByStop) {
        boolean hasSuggestion = false;
        boolean hasSampleForecast = false;
        for (int stopIndex = 0; stopIndex < suggestedForecastByStop.size(); stopIndex++) {
            if (suggestedForecastByStop.get(stopIndex) == null) {
                continue;
            }
            hasSuggestion = true;
            hasSampleForecast |= realtimeAreaByStop.get(stopIndex).dataSource() == RealtimeDataSource.DEMO;
        }
        if (!hasSuggestion) {
            return null;
        }
        return hasSampleForecast
                ? RouteResponse.VISIT_TIME_NOTE_SAMPLE_CROWD_FORECAST_ONLY
                : RouteResponse.VISIT_TIME_NOTE_CROWD_FORECAST_ONLY;
    }

    private RouteStop toRouteStop(
            int order, OrderedRoutePoint orderedRoutePoint, CongestionForecast suggestedForecast) {
        RoutePoint routePoint = orderedRoutePoint.routePoint();
        return new RouteStop(
                order,
                routePoint.placeMentionId(),
                routePoint.displayName(),
                routePoint.latitude(),
                routePoint.longitude(),
                orderedRoutePoint.distanceFromPreviousMeters(),
                suggestedForecast == null ? null : suggestedForecast.time(),
                suggestedForecast == null ? null : suggestedForecast.congestionLevel());
    }
}
