package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaTrend;
import kr.twinfang.seoulit.operator.OperatorResponses.OutsideArea;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import org.junit.jupiter.api.Test;

// 뜨는 지역 계산 검사: 영상 수, 쇼츠 비율, 떠오르는 기준, 조사 밖 지역, 대기·AI 추정 집계
class AreaTrendCalculatorTest {

    private static final int MINIMUM_VIDEO_COUNT = 3;
    private static final double RISING_MULTIPLE = 2.0;
    private static final SurveyArea HONGDAE = new SurveyArea("홍대", 5.0, 37.55, 126.92);
    private static final SurveyArea MYEONGDONG = new SurveyArea("명동", 40.0, 37.56, 126.98);

    private final AreaTrendCalculator areaTrendCalculator = new AreaTrendCalculator();

    @Test
    void countsAVideoOncePerAreaEvenWithTwoPlaces() {
        List<OperatorPlace> places = List.of(createPlace("a", Set.of(1L)), createPlace("b", Set.of(1L)));
        Map<String, PlaceArea> areaByPlaceKey = Map.of("a", ok("홍대"), "b", ok("홍대"));

        TrendArea area = findArea(calculate(places, areaByPlaceKey, 10), "홍대");

        assertThat(area.videoCount()).isEqualTo(1);
        assertThat(area.placeKeys()).containsExactly("a", "b");
    }

    @Test
    void marksAreaRisingAtExactlyTwiceTheVisitRate() {
        // 전체 100, 영상 10 > 10.0%, 방문율 5.0
        TrendArea area = findArea(calculate(createPlacesInArea("홍대", 10), areaOf("홍대", 10), 100), "홍대");

        assertThat(area.shortsRate()).isEqualTo(10.0);
        assertThat(area.multiple()).isEqualTo(2.0);
        assertThat(area.isRising()).isTrue();
    }

    @Test
    void doesNotMarkRisingBelowTwiceTheVisitRate() {
        TrendArea area = findArea(calculate(createPlacesInArea("홍대", 9), areaOf("홍대", 9), 100), "홍대");

        assertThat(area.isRising()).isFalse();
    }

    @Test
    void doesNotMarkRisingBelowMinimumVideoCount() {
        // 방문율의 2배를 넘어도 영상이 2개면 아님
        TrendArea area = findArea(calculate(createPlacesInArea("홍대", 2), areaOf("홍대", 2), 10), "홍대");

        assertThat(area.shortsRate()).isEqualTo(20.0);
        assertThat(area.isRising()).isFalse();
    }

    @Test
    void decidesRisingByUnroundedRate() {
        // 배수가 1.99999...이면 소수 1자리로는 2.0이지만 기준(2배)에는 못 미침
        SurveyArea precise = new SurveyArea("홍대", 0.1000001, 37.55, 126.92);

        List<OperatorPlace> places = createPlacesInArea("홍대", 3);
        AreaTrend trend = areaTrendCalculator.calculate(
                places, areaOf("홍대", 3), List.of(precise), 1500, MINIMUM_VIDEO_COUNT, RISING_MULTIPLE);

        assertThat(trend.areas().get(0).multiple()).isEqualTo(2.0);
        assertThat(trend.areas().get(0).isRising()).isFalse();
    }

    @Test
    void roundsRateAndMultipleToOneDecimalHalfUp() {
        // 1/3 = 33.333...%, 방문율 40.0 → 0.8333...배
        TrendArea area = findArea(calculate(createPlacesInArea("명동", 1), areaOf("명동", 1), 3), "명동");

        assertThat(area.shortsRate()).isEqualTo(33.3);
        assertThat(area.multiple()).isEqualTo(0.8);
    }

    @Test
    void groupsOutsidePlacesByDongName() {
        List<OperatorPlace> places = List.of(
                createPlace("a", Set.of(1L)), createPlace("b", Set.of(1L)), createPlace("c", Set.of(2L)));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "a", outside("망원동"), "b", outside("망원동"), "c", outside("망원동"));

        AreaTrend trend = calculate(places, areaByPlaceKey, 10);

        assertThat(trend.outsideAreas()).extracting(OutsideArea::name).containsExactly("망원동");
        assertThat(trend.outsideAreas().get(0).videoCount()).isEqualTo(2);
        assertThat(trend.outsideAreas().get(0).placeKeys()).containsExactly("a", "b", "c");
    }

    @Test
    void treatsOutsidePlaceWithoutNameAsUndetermined() {
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>();
        areaByPlaceKey.put("a", new PlaceArea("outside", null, null, null));
        areaByPlaceKey.put("b", new PlaceArea("outside", null, null, "  "));

        AreaTrend trend = calculate(List.of(createPlace("a", Set.of(1L)), createPlace("b", Set.of(2L))),
                areaByPlaceKey, 10);

        assertThat(trend.outsideAreas()).isEmpty();
        assertThat(trend.pendingPlaceCount()).isZero();
    }

    @Test
    void skipsUndeterminedAndCountsPending() {
        List<OperatorPlace> places = List.of(
                createPlace("undetermined", Set.of(1L)),
                createPlace("pending", Set.of(2L)),
                createPlace("unavailable", Set.of(3L)),
                createPlace("missing", Set.of(4L)));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "undetermined", new PlaceArea("undetermined", null, null, null),
                "pending", new PlaceArea("pending", null, null, null),
                "unavailable", new PlaceArea("unavailable", null, null, null));

        AreaTrend trend = calculate(places, areaByPlaceKey, 10);

        assertThat(trend.pendingPlaceCount()).isEqualTo(3);
        assertThat(trend.areas()).allMatch(area -> area.videoCount() == 0);
        assertThat(trend.outsideAreas()).isEmpty();
    }

    @Test
    void treatsAreaNameMissingFromSurveyAsUndetermined() {
        AreaTrend trend = calculate(
                List.of(createPlace("a", Set.of(1L))), Map.of("a", ok("없는 지역")), 10);

        assertThat(trend.areas()).allMatch(area -> area.videoCount() == 0);
        assertThat(trend.outsideAreas()).isEmpty();
        assertThat(trend.pendingPlaceCount()).isZero();
    }

    @Test
    void countsAiEstimates() {
        List<OperatorPlace> places = List.of(
                createPlace("a", Set.of(1L)), createPlace("b", Set.of(2L)), createPlace("c", Set.of(3L)));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "a", new PlaceArea("ok", "홍대", "ai", null),
                "b", new PlaceArea("ok", "홍대", "facility", null),
                "c", new PlaceArea("outside", null, "ai", "망원동"));

        AreaTrend trend = calculate(places, areaByPlaceKey, 10);

        assertThat(trend.aiEstimatedPlaceCount()).isEqualTo(1);
        assertThat(findArea(trend, "홍대").aiEstimatedPlaceCount()).isEqualTo(1);
        assertThat(findArea(trend, "명동").aiEstimatedPlaceCount()).isZero();
    }

    @Test
    void returnsZeroRatesWhenThereAreNoVideos() {
        AreaTrend trend = calculate(List.of(), Map.of(), 0);

        TrendArea area = findArea(trend, "홍대");
        assertThat(area.shortsRate()).isZero();
        assertThat(area.multiple()).isZero();
        assertThat(area.isRising()).isFalse();
        assertThat(trend.areas()).hasSize(2);
    }

    @Test
    void keepsSurveyAreasWithoutVideosAndOrdersRisingFirst() {
        // 홍대: 영상 10/100 → 2.0배 떠오름, 명동: 영상 20/100 → 0.5배, 조사 지역 외 영상 없음
        List<OperatorPlace> places = new ArrayList<>(createPlacesInArea("홍대", 10));
        places.addAll(createPlacesInArea("명동", 20, 100));
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>(areaOf("홍대", 10));
        areaByPlaceKey.putAll(areaOf("명동", 20));

        AreaTrend trend = calculate(places, areaByPlaceKey, 100);

        assertThat(trend.areas()).extracting(TrendArea::name).containsExactly("홍대", "명동");
        assertThat(trend.areas()).extracting(TrendArea::isRising).containsExactly(true, false);
    }

    @Test
    void ordersByMultipleThenVideoCountWithinSameRisingState() {
        SurveyArea first = new SurveyArea("가", 10.0, 0, 0);
        SurveyArea second = new SurveyArea("나", 10.0, 0, 0);
        SurveyArea third = new SurveyArea("다", 20.0, 0, 0);
        List<OperatorPlace> places = new ArrayList<>();
        places.addAll(createPlacesInArea("가", 5, 0));
        places.addAll(createPlacesInArea("나", 8, 100));
        places.addAll(createPlacesInArea("다", 8, 200));
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>();
        areaByPlaceKey.putAll(areaOf("가", 5));
        areaByPlaceKey.putAll(areaOf("나", 8));
        areaByPlaceKey.putAll(areaOf("다", 8));

        AreaTrend trend = areaTrendCalculator.calculate(
                places, areaByPlaceKey, List.of(third, first, second), 100, MINIMUM_VIDEO_COUNT, RISING_MULTIPLE);

        // 가 5%(0.5배, 영상 5) < 나 8%(0.8배) 이고 다는 8%/20=0.4배
        assertThat(trend.areas()).extracting(TrendArea::name).containsExactly("나", "가", "다");
    }

    private AreaTrend calculate(
            List<OperatorPlace> places, Map<String, PlaceArea> areaByPlaceKey, long totalVideoCount) {
        return areaTrendCalculator.calculate(
                places, areaByPlaceKey, List.of(HONGDAE, MYEONGDONG), totalVideoCount, MINIMUM_VIDEO_COUNT,
                RISING_MULTIPLE);
    }

    private TrendArea findArea(AreaTrend trend, String name) {
        return trend.areas().stream().filter(area -> area.name().equals(name)).findFirst().orElseThrow();
    }

    private List<OperatorPlace> createPlacesInArea(String areaName, int videoCount) {
        return createPlacesInArea(areaName, videoCount, 0);
    }

    // 영상마다 장소 1곳, 영상 번호는 firstVideoId부터
    private List<OperatorPlace> createPlacesInArea(String areaName, int videoCount, long firstVideoId) {
        List<OperatorPlace> places = new ArrayList<>();
        for (int index = 0; index < videoCount; index++) {
            places.add(createPlace(areaName + "-" + index, Set.of(firstVideoId + index)));
        }
        return places;
    }

    private Map<String, PlaceArea> areaOf(String areaName, int videoCount) {
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>();
        for (int index = 0; index < videoCount; index++) {
            areaByPlaceKey.put(areaName + "-" + index, ok(areaName));
        }
        return areaByPlaceKey;
    }

    private PlaceArea ok(String areaName) {
        return new PlaceArea("ok", areaName, "facility", null);
    }

    private PlaceArea outside(String outsideName) {
        return new PlaceArea("outside", null, "address", outsideName);
    }

    private OperatorPlace createPlace(String placeKey, Set<Long> videoIds) {
        return new OperatorPlace(
                placeKey, placeKey, List.of(placeKey), "attraction", null, "근거", null,
                0L, videoIds.size(), Map.of("en", videoIds.size()), videoIds, List.of());
    }
}
