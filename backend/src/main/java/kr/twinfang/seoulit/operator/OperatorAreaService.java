package kr.twinfang.seoulit.operator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.UnaryOperator;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceQuery;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitRates;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaTrend;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 뜨는 지역 조회: 실태조사 방문율 + 최근 3개월 영상의 장소별 지역 판정(데이터 서버) > 지역별 쇼츠 비율
 * 지역은 데이터 서버가 정하고 여기서는 계산하지 않음. 값은 저장하지도 캐시하지도 않음
 * 외부 호출 동안 DB 연결을 잡지 않도록 트랜잭션을 걸지 않음
 */
@Service
@RequiredArgsConstructor
public class OperatorAreaService {

    private static final int PERIOD_MONTH_COUNT = 3;
    private static final String SINGLE_FLIGHT_KEY = "areas";
    // 숫자 id만 있는 예전 재단 ID는 공식 장소 id가 아님 (공식 장소 id는 tour-132183처럼 '-'가 있음)
    private static final String OFFICIAL_ID_SEPARATOR = "-";

    private final PlaceMentionRepository placeMentionRepository;
    private final AnalysisRepository analysisRepository;
    private final OperatorPlaceCollector operatorPlaceCollector;
    private final OperatorDataClient operatorDataClient;
    private final AreaTrendCalculator areaTrendCalculator;
    private final OperatorProperties operatorProperties;
    // 동시에 온 요청은 데이터 서버를 한 번만 조회 (결과를 남기지 않음)
    private final SingleFlight<AreaResponse> singleFlight = new SingleFlight<>();

    public AreaResponse findAreas() {
        return singleFlight.run(SINGLE_FLIGHT_KEY, this::createAreas, UnaryOperator.identity());
    }

    private AreaResponse createAreas() {
        Optional<VisitRates> visitRates = operatorDataClient.fetchVisitRates();
        if (visitRates.isEmpty()) {
            return createUnavailableResponse();
        }
        Instant since = SeoulTime.toStartOfDayInstant(LocalDate.now(SeoulTime.ZONE_ID).minusMonths(PERIOD_MONTH_COUNT));
        List<OperatorPlace> places =
                operatorPlaceCollector.collect(placeMentionRepository.findCompletedMentionsSince(since));
        Optional<Map<String, PlaceArea>> areaByPlaceKey =
                operatorDataClient.findPlaceAreas(places.stream().map(this::toPlaceQuery).toList());
        if (areaByPlaceKey.isEmpty()) {
            return createUnavailableResponse();
        }

        long totalVideoCount = analysisRepository.countDistinctVideosSince(since);
        AreaTrend trend = areaTrendCalculator.calculate(
                places, areaByPlaceKey.get(), visitRates.get().places(), totalVideoCount,
                operatorProperties.risingMinimumVideoCount(), operatorProperties.risingMultiple());
        return new AreaResponse(
                true,
                visitRates.get().source(),
                visitRates.get().sourceUrl(),
                visitRates.get().sampleSize(),
                totalVideoCount,
                operatorProperties.risingMinimumVideoCount(),
                operatorProperties.risingMultiple(),
                trend.pendingPlaceCount(),
                trend.aiEstimatedPlaceCount(),
                trend.areas(),
                trend.outsideAreas());
    }

    private AreaResponse createUnavailableResponse() {
        return new AreaResponse(false, "", "", 0, 0, 0, 0, 0, 0, List.of(), List.of());
    }

    private PlaceQuery toPlaceQuery(OperatorPlace place) {
        return new PlaceQuery(
                place.placeKey(), place.names(), place.category(), place.areaHint(), place.evidence(),
                toOfficialPlaceId(place.officialContentId()));
    }

    private String toOfficialPlaceId(String officialContentId) {
        return officialContentId != null && officialContentId.contains(OFFICIAL_ID_SEPARATOR)
                ? officialContentId
                : null;
    }
}
