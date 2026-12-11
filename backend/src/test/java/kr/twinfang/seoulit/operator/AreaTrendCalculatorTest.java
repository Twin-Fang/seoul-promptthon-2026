package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaTrend;
import kr.twinfang.seoulit.operator.OperatorResponses.OutsideArea;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import org.junit.jupiter.api.Test;

// 뜨는 지역 계산 검사: 8주 주별 버킷, 급상승 경계, 분류 집계, 기간 밖 영상 제외, 조사 밖 지역, 대기·AI 추정 집계
class AreaTrendCalculatorTest {

    private static final int MINIMUM_VIDEO_COUNT = 3;
    private static final double RISING_MULTIPLE = 2.0;
    // 수요일: 마지막 주 = 12-14 ~ 12-20, 첫 주 = 10-26 ~ 11-01
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 16);
    private static final LocalDate FIRST_WEEK_MONDAY = LocalDate.of(2026, 10, 26);
    private static final SurveyArea HONGDAE = new SurveyArea("홍대", 5.0, 37.55, 126.92);
    private static final SurveyArea MYEONGDONG = new SurveyArea("명동", 40.0, 37.56, 126.98);

    private final AreaTrendCalculator areaTrendCalculator = new AreaTrendCalculator();

    @Test
    void findsPeriodStartAsMondayOfEightWeeksEndingThisWeek() {
        assertThat(AreaTrendCalculator.findPeriodStart(TODAY)).isEqualTo(FIRST_WEEK_MONDAY);
        // 일요일은 그 주의 마지막 날
        assertThat(AreaTrendCalculator.findPeriodStart(LocalDate.of(2026, 12, 20))).isEqualTo(FIRST_WEEK_MONDAY);
        assertThat(AreaTrendCalculator.findPeriodStart(LocalDate.of(2026, 12, 21)))
                .isEqualTo(FIRST_WEEK_MONDAY.plusWeeks(1));
    }

    @Test
    void bucketsVideosByWeekWithBoundaryDays() {
        List<OperatorPlace> places = List.of(createPlace("a", "attraction", 0,
                video(1, FIRST_WEEK_MONDAY), // 첫 주 월요일 > 0
                video(2, FIRST_WEEK_MONDAY.plusDays(6)), // 첫 주 일요일 > 0
                video(3, FIRST_WEEK_MONDAY.plusDays(7)), // 둘째 주 월요일 > 1
                video(4, LocalDate.of(2026, 12, 14)), // 마지막 주 월요일 > 7
                video(5, LocalDate.of(2026, 12, 20)))); // 마지막 주 일요일 > 7

        TrendArea area = findArea(calculate(places, Map.of("a", ok("홍대"))), "홍대");

        assertThat(area.weeklyVideoCounts()).containsExactly(2, 1, 0, 0, 0, 0, 0, 2);
        assertThat(area.videoCount()).isEqualTo(5);
        assertThat(area.previousVideoCount()).isEqualTo(3);
        assertThat(area.recentVideoCount()).isEqualTo(2);
    }

    @Test
    void splitsRecentFourWeeksFromPreviousFourWeeks() {
        List<OperatorPlace> places = List.of(createPlace("a", "attraction", 0,
                video(1, FIRST_WEEK_MONDAY.plusWeeks(3)), // 이전 4주의 마지막
                video(2, FIRST_WEEK_MONDAY.plusWeeks(4)))); // 최근 4주의 처음

        TrendArea area = findArea(calculate(places, Map.of("a", ok("홍대"))), "홍대");

        assertThat(area.previousVideoCount()).isEqualTo(1);
        assertThat(area.recentVideoCount()).isEqualTo(1);
    }

    @Test
    void excludesVideosOutsideEightWeeks() {
        List<OperatorPlace> places = List.of(
                createPlace("old", "attraction", 0, video(1, FIRST_WEEK_MONDAY.minusDays(1))),
                createPlace("future", "attraction", 0, video(2, LocalDate.of(2026, 12, 21))),
                createPlace("in", "attraction", 0, video(3, TODAY)));
        Map<String, PlaceArea> areaByPlaceKey =
                Map.of("old", ok("홍대"), "future", ok("홍대"), "in", ok("홍대"));

        TrendArea area = findArea(calculate(places, areaByPlaceKey), "홍대");

        assertThat(area.videoCount()).isEqualTo(1);
        // 8주 안 영상이 없는 장소는 places, placeKeys 에서 뺌
        assertThat(area.placeKeys()).containsExactly("in");
        assertThat(area.places()).extracting(place -> place.placeKey()).containsExactly("in");
    }

    @Test
    void countsAVideoOncePerAreaEvenWithTwoPlaces() {
        List<OperatorPlace> places = List.of(
                createPlace("a", "attraction", 0, video(1, TODAY)),
                createPlace("b", "attraction", 0, video(1, TODAY)));

        TrendArea area = findArea(calculate(places, Map.of("a", ok("홍대"), "b", ok("홍대"))), "홍대");

        assertThat(area.videoCount()).isEqualTo(1);
        assertThat(area.weeklyVideoCounts().get(7)).isEqualTo(1);
        assertThat(area.placeKeys()).containsExactly("a", "b");
    }

    @Test
    void marksRisingWhenPreviousIsZeroAndRecentReachesTwice() {
        // previous 0 > 기준은 max(0,1)=1 의 2배 = 2, 영상 3개 이상
        TrendArea area = findArea(calculate(placesInWeek("a", 3, 7), areaOf("a", 3)), "홍대");

        assertThat(area.previousVideoCount()).isZero();
        assertThat(area.recentVideoCount()).isEqualTo(3);
        assertThat(area.multiple()).isEqualTo(3.0);
        assertThat(area.isRising()).isTrue();
    }

    @Test
    void doesNotMarkRisingBelowMinimumVideoCount() {
        TrendArea area = findArea(calculate(placesInWeek("a", 2, 7), areaOf("a", 2)), "홍대");

        assertThat(area.multiple()).isEqualTo(2.0);
        assertThat(area.isRising()).isFalse();
    }

    @Test
    void marksRisingAtExactlyTwicePreviousAndNotBelow() {
        // previous 2, recent 4 > 정확히 2배 > 급상승
        List<OperatorPlace> atBoundary = new ArrayList<>(placesInWeek("p", 2, 0));
        atBoundary.addAll(placesInWeek("r", 4, 7));
        Map<String, PlaceArea> boundaryAreas = new HashMap<>(areaOf("p", 2));
        boundaryAreas.putAll(areaOf("r", 4));
        assertThat(findArea(calculate(atBoundary, boundaryAreas), "홍대").isRising()).isTrue();

        // previous 2, recent 3 > 2배 미만
        List<OperatorPlace> belowBoundary = new ArrayList<>(placesInWeek("p", 2, 0));
        belowBoundary.addAll(placesInWeek("r", 3, 7));
        Map<String, PlaceArea> belowAreas = new HashMap<>(areaOf("p", 2));
        belowAreas.putAll(areaOf("r", 3));
        TrendArea below = findArea(calculate(belowBoundary, belowAreas), "홍대");
        assertThat(below.multiple()).isEqualTo(1.5);
        assertThat(below.isRising()).isFalse();
    }

    @Test
    void roundsMultipleToOneDecimalHalfUp() {
        // recent 5 ÷ previous 3 = 1.666... > 1.7
        List<OperatorPlace> places = new ArrayList<>(placesInWeek("p", 3, 0));
        places.addAll(placesInWeek("r", 5, 7));
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>(areaOf("p", 3));
        areaByPlaceKey.putAll(areaOf("r", 5));

        assertThat(findArea(calculate(places, areaByPlaceKey), "홍대").multiple()).isEqualTo(1.7);
    }

    @Test
    void countsCategoryVideosWithoutDuplicatesAndUsesOtherForMissingCategory() {
        List<OperatorPlace> places = List.of(
                createPlace("a", "맛집", 0, video(1, TODAY), video(2, TODAY)),
                createPlace("b", "맛집", 0, video(2, TODAY), video(3, TODAY)),
                createPlace("c", "명소", 0, video(1, TODAY)),
                createPlace("d", null, 0, video(4, TODAY)));
        Map<String, PlaceArea> areaByPlaceKey =
                Map.of("a", ok("홍대"), "b", ok("홍대"), "c", ok("홍대"), "d", ok("홍대"));

        TrendArea area = findArea(calculate(places, areaByPlaceKey), "홍대");

        // 맛집: 영상 1,2,3 (중복 제거) / 명소: 1 / 기타: 4
        assertThat(area.categoryVideoCounts()).containsEntry("맛집", 3).containsEntry("명소", 1)
                .containsEntry("기타", 1);
        assertThat(area.categoryVideoCounts().keySet()).first().isEqualTo("맛집");
    }

    @Test
    void listsAreaPlacesWithEightWeekCountsAndViewsMostVideosFirst() {
        List<OperatorPlace> places = List.of(
                createPlace("few", "명소", 0, video(1, TODAY, 500L)),
                createPlace("many", "맛집", 0,
                        video(2, TODAY, 100L), video(3, TODAY, null), video(4, FIRST_WEEK_MONDAY.minusDays(1), 9_000L)));

        TrendArea area = findArea(calculate(places, Map.of("few", ok("홍대"), "many", ok("홍대"))), "홍대");

        assertThat(area.places()).extracting(place -> place.placeKey()).containsExactly("many", "few");
        // 기간 밖 영상(9000)과 조회수 모르는 영상은 합계에 넣지 않음
        assertThat(area.places().get(0).videoCount()).isEqualTo(2);
        assertThat(area.places().get(0).viewCount()).isEqualTo(100L);
        assertThat(area.places().get(0).category()).isEqualTo("맛집");
        assertThat(area.places().get(0).displayName()).isEqualTo("many");
        assertThat(area.places().get(1).viewCount()).isEqualTo(500L);
    }

    @Test
    void groupsOutsidePlacesByDongNameWithinPeriod() {
        List<OperatorPlace> places = List.of(
                createPlace("a", "명소", 0, video(1, TODAY)),
                createPlace("b", "명소", 0, video(1, TODAY)),
                createPlace("c", "명소", 0, video(2, TODAY)),
                createPlace("old", "명소", 0, video(3, FIRST_WEEK_MONDAY.minusDays(1))));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "a", outside("망원동"), "b", outside("망원동"), "c", outside("망원동"), "old", outside("망원동"));

        AreaTrend trend = calculate(places, areaByPlaceKey);

        assertThat(trend.outsideAreas()).extracting(OutsideArea::name).containsExactly("망원동");
        assertThat(trend.outsideAreas().get(0).videoCount()).isEqualTo(2);
        assertThat(trend.outsideAreas().get(0).placeKeys()).containsExactly("a", "b", "c");
    }

    @Test
    void treatsOutsidePlaceWithoutNameAsUndetermined() {
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>();
        areaByPlaceKey.put("a", new PlaceArea("outside", null, null, null));
        areaByPlaceKey.put("b", new PlaceArea("outside", null, null, "  "));

        AreaTrend trend = calculate(
                List.of(createPlace("a", "명소", 0, video(1, TODAY)), createPlace("b", "명소", 0, video(2, TODAY))),
                areaByPlaceKey);

        assertThat(trend.outsideAreas()).isEmpty();
        assertThat(trend.pendingPlaceCount()).isZero();
    }

    @Test
    void skipsUndeterminedAndCountsPending() {
        List<OperatorPlace> places = List.of(
                createPlace("undetermined", "명소", 0, video(1, TODAY)),
                createPlace("pending", "명소", 0, video(2, TODAY)),
                createPlace("unavailable", "명소", 0, video(3, TODAY)),
                createPlace("missing", "명소", 0, video(4, TODAY)));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "undetermined", new PlaceArea("undetermined", null, null, null),
                "pending", new PlaceArea("pending", null, null, null),
                "unavailable", new PlaceArea("unavailable", null, null, null));

        AreaTrend trend = calculate(places, areaByPlaceKey);

        assertThat(trend.pendingPlaceCount()).isEqualTo(3);
        assertThat(trend.areas()).allMatch(area -> area.videoCount() == 0);
        assertThat(trend.outsideAreas()).isEmpty();
    }

    @Test
    void treatsAreaNameMissingFromSurveyAsUndetermined() {
        AreaTrend trend = calculate(
                List.of(createPlace("a", "명소", 0, video(1, TODAY))), Map.of("a", ok("없는 지역")));

        assertThat(trend.areas()).allMatch(area -> area.videoCount() == 0);
        assertThat(trend.outsideAreas()).isEmpty();
        assertThat(trend.pendingPlaceCount()).isZero();
    }

    @Test
    void countsAiEstimatesOnlyForPlacesInPeriod() {
        List<OperatorPlace> places = List.of(
                createPlace("a", "명소", 0, video(1, TODAY)),
                createPlace("b", "명소", 0, video(2, TODAY)),
                createPlace("c", "명소", 0, video(3, TODAY)),
                createPlace("old", "명소", 0, video(4, FIRST_WEEK_MONDAY.minusDays(1))));
        Map<String, PlaceArea> areaByPlaceKey = Map.of(
                "a", new PlaceArea("ok", "홍대", "ai", null),
                "b", new PlaceArea("ok", "홍대", "facility", null),
                "c", new PlaceArea("outside", null, "ai", "망원동"),
                "old", new PlaceArea("ok", "홍대", "ai", null));

        AreaTrend trend = calculate(places, areaByPlaceKey);

        assertThat(trend.aiEstimatedPlaceCount()).isEqualTo(1);
        assertThat(findArea(trend, "홍대").aiEstimatedPlaceCount()).isEqualTo(1);
        assertThat(findArea(trend, "명동").aiEstimatedPlaceCount()).isZero();
    }

    @Test
    void returnsZeroValuesWhenThereAreNoVideos() {
        AreaTrend trend = calculate(List.of(), Map.of());

        TrendArea area = findArea(trend, "홍대");
        assertThat(area.videoCount()).isZero();
        assertThat(area.weeklyVideoCounts()).containsExactly(0, 0, 0, 0, 0, 0, 0, 0);
        assertThat(area.multiple()).isZero();
        assertThat(area.isRising()).isFalse();
        assertThat(area.places()).isEmpty();
        assertThat(area.categoryVideoCounts()).isEmpty();
        assertThat(trend.areas()).hasSize(2);
    }

    @Test
    void ordersRisingFirstThenMultipleThenVideoCount() {
        // 홍대: recent 4 / previous 0 > 4.0 급상승, 명동: recent 1 / previous 3 > 0.3
        List<OperatorPlace> places = new ArrayList<>(placesInWeek("h", 4, 7));
        places.addAll(placesInWeek("m1", 1, 7));
        places.addAll(placesInWeek("m2", 3, 0));
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>(areaOf("h", 4));
        areaOf("m1", 1).forEach((key, value) -> areaByPlaceKey.put(key, ok("명동")));
        areaOf("m2", 3).forEach((key, value) -> areaByPlaceKey.put(key, ok("명동")));

        AreaTrend trend = areaTrendCalculator.calculate(
                places, areaByPlaceKey, List.of(MYEONGDONG, HONGDAE), TODAY, MINIMUM_VIDEO_COUNT, RISING_MULTIPLE);

        assertThat(trend.areas()).extracting(TrendArea::name).containsExactly("홍대", "명동");
        assertThat(trend.areas()).extracting(TrendArea::isRising).containsExactly(true, false);
    }

    private AreaTrend calculate(List<OperatorPlace> places, Map<String, PlaceArea> areaByPlaceKey) {
        return areaTrendCalculator.calculate(
                places, areaByPlaceKey, List.of(HONGDAE, MYEONGDONG), TODAY, MINIMUM_VIDEO_COUNT, RISING_MULTIPLE);
    }

    private TrendArea findArea(AreaTrend trend, String name) {
        return trend.areas().stream().filter(area -> area.name().equals(name)).findFirst().orElseThrow();
    }

    // 지정한 주 번호(0~7)에 영상 videoCount개, 영상마다 장소 1곳 (영상 id는 장소 키 해시로 구분)
    private List<OperatorPlace> placesInWeek(String keyPrefix, int videoCount, int weekIndex) {
        List<OperatorPlace> places = new ArrayList<>();
        for (int index = 0; index < videoCount; index++) {
            long videoId = (keyPrefix + index).hashCode();
            places.add(createPlace(keyPrefix + "-" + index, "명소", 0,
                    video(videoId, FIRST_WEEK_MONDAY.plusWeeks(weekIndex))));
        }
        return places;
    }

    private Map<String, PlaceArea> areaOf(String keyPrefix, int placeCount) {
        Map<String, PlaceArea> areaByPlaceKey = new HashMap<>();
        for (int index = 0; index < placeCount; index++) {
            areaByPlaceKey.put(keyPrefix + "-" + index, ok("홍대"));
        }
        return areaByPlaceKey;
    }

    private PlaceArea ok(String areaName) {
        return new PlaceArea("ok", areaName, "facility", null);
    }

    private PlaceArea outside(String outsideName) {
        return new PlaceArea("outside", null, "address", outsideName);
    }

    private OperatorVideo video(long videoId, LocalDate publishedOn) {
        return video(videoId, publishedOn, null);
    }

    private OperatorVideo video(long videoId, LocalDate publishedOn, Long viewCount) {
        return new OperatorVideo(videoId, "title", "url", "channel", viewCount, "en", publishedOn, "근거");
    }

    private OperatorPlace createPlace(String placeKey, String category, long viewCount, OperatorVideo... videos) {
        List<OperatorVideo> videoList = List.of(videos);
        return new OperatorPlace(
                placeKey, placeKey, List.of(placeKey), category, null, "근거", null,
                viewCount, videoList.size(), Map.of("en", videoList.size()),
                videoList.stream().map(OperatorVideo::videoId).collect(java.util.stream.Collectors.toSet()),
                videoList);
    }
}
