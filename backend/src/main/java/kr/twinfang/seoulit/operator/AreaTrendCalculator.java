package kr.twinfang.seoulit.operator;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaPlace;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaTrend;
import kr.twinfang.seoulit.operator.OperatorResponses.OutsideArea;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import org.springframework.stereotype.Component;

/**
 * 지역별 최근 8주 영상 집계와 급상승 판정. 장소가 어느 지역인지는 데이터 서버의 판정을 그대로 쓰고 여기서 정하지 않음
 * 주(월요일 시작, 서울 시간)별로 영상 수를 세고 영상은 지역마다 한 번만 셈 (같은 지역의 장소가 여러 곳이어도 1)
 */
@Component
public class AreaTrendCalculator {

    private static final String STATUS_OK = "ok";
    private static final String STATUS_OUTSIDE = "outside";
    private static final String STATUS_UNDETERMINED = "undetermined";
    private static final String BASIS_AI = "ai";
    // 집계 기간: 8주 = 이전 4주 + 최근 4주
    private static final int PERIOD_WEEK_COUNT = 8;
    private static final int RECENT_WEEK_COUNT = 4;
    private static final String UNCATEGORIZED_NAME = "기타";
    // 급상승 최소 조건: 최근 4주 영상 수, 최근 4주 중 영상이 있는 주 수 (한 주에 몰린 지역은 제외)
    private static final int RISING_MINIMUM_RECENT_VIDEO_COUNT = 6;
    private static final int RISING_MINIMUM_RECENT_ACTIVE_WEEK_COUNT = 2;

    /**
     * 집계 기간의 첫 날: 오늘이 속한 주를 마지막으로 하는 8주의 첫 월요일
     */
    public static LocalDate findPeriodStart(LocalDate today) {
        return SeoulTime.findWeekStart(today).minusWeeks(PERIOD_WEEK_COUNT - 1);
    }

    public AreaTrend calculate(
            List<OperatorPlace> places,
            Map<String, PlaceArea> areaByPlaceKey,
            List<SurveyArea> surveyAreas,
            LocalDate today,
            int minimumVideoCount,
            double risingMultiple) {
        LocalDate periodStart = findPeriodStart(today);
        Set<String> surveyAreaNames = surveyAreas.stream().map(SurveyArea::name).collect(Collectors.toSet());
        Map<String, List<PlaceInPeriod>> placesBySurveyAreaName = new LinkedHashMap<>();
        Map<String, List<PlaceInPeriod>> placesByOutsideName = new LinkedHashMap<>();
        int pendingPlaceCount = 0;
        for (OperatorPlace place : places) {
            PlaceArea placeArea = areaByPlaceKey.get(place.placeKey());
            if (isPending(placeArea)) {
                pendingPlaceCount++;
                continue;
            }
            // 8주 안 영상이 없는 장소는 어느 지역에도 넣지 않음
            PlaceInPeriod placeInPeriod = toPlaceInPeriod(place, periodStart);
            if (placeInPeriod == null) {
                continue;
            }
            if (STATUS_OK.equals(placeArea.status()) && surveyAreaNames.contains(placeArea.areaName())) {
                placesBySurveyAreaName.computeIfAbsent(placeArea.areaName(), name -> new ArrayList<>())
                        .add(placeInPeriod);
            } else if (STATUS_OUTSIDE.equals(placeArea.status()) && !isBlank(placeArea.outsideName())) {
                placesByOutsideName.computeIfAbsent(placeArea.outsideName(), name -> new ArrayList<>())
                        .add(placeInPeriod);
            }
            // undetermined, 조사에 없는 이름의 ok, 이름 없는 outside는 어디에도 세지 않음
        }

        List<TrendArea> trendAreas = surveyAreas.stream()
                .map(surveyArea -> createTrendArea(
                        surveyArea, placesBySurveyAreaName.getOrDefault(surveyArea.name(), List.of()),
                        areaByPlaceKey, minimumVideoCount, risingMultiple))
                .sorted(Comparator.comparing(TrendArea::isRising).reversed()
                        .thenComparing(Comparator.comparingDouble(TrendArea::multiple).reversed())
                        .thenComparing(Comparator.comparingInt(TrendArea::videoCount).reversed()))
                .toList();
        List<OutsideArea> outsideAreas = placesByOutsideName.entrySet().stream()
                .map(entry -> new OutsideArea(
                        entry.getKey(), countDistinctVideos(entry.getValue()), toPlaceKeys(entry.getValue())))
                .sorted(Comparator.comparingInt(OutsideArea::videoCount).reversed())
                .toList();
        int aiEstimatedPlaceCount = trendAreas.stream().mapToInt(TrendArea::aiEstimatedPlaceCount).sum();
        return new AreaTrend(trendAreas, outsideAreas, pendingPlaceCount, aiEstimatedPlaceCount);
    }

    // 답이 없거나 아직 판정 중이거나 조회할 수 없는 장소 (undetermined와 달리 나중에 정해질 수 있음)
    private boolean isPending(PlaceArea placeArea) {
        return placeArea == null
                || !(STATUS_OK.equals(placeArea.status())
                        || STATUS_OUTSIDE.equals(placeArea.status())
                        || STATUS_UNDETERMINED.equals(placeArea.status()));
    }

    // 장소 > 8주 안 영상만 남긴 장소 (영상이 없으면 null)
    private PlaceInPeriod toPlaceInPeriod(OperatorPlace place, LocalDate periodStart) {
        Map<Long, Integer> weekIndexByVideoId = new LinkedHashMap<>();
        long viewCount = 0;
        for (OperatorVideo video : place.videos()) {
            int weekIndex = findWeekIndex(video.publishedOn(), periodStart);
            if (weekIndex >= 0 && weekIndexByVideoId.putIfAbsent(video.videoId(), weekIndex) == null
                    && video.viewCount() != null) {
                viewCount += video.viewCount();
            }
        }
        return weekIndexByVideoId.isEmpty() ? null : new PlaceInPeriod(place, weekIndexByVideoId, viewCount);
    }

    // 게시일 > 기간 안 주 번호 (0 = 가장 오래된 주, 기간 밖이면 -1)
    private int findWeekIndex(LocalDate publishedOn, LocalDate periodStart) {
        long weekIndex = ChronoUnit.WEEKS.between(periodStart, SeoulTime.findWeekStart(publishedOn));
        return weekIndex >= 0 && weekIndex < PERIOD_WEEK_COUNT ? (int) weekIndex : -1;
    }

    private TrendArea createTrendArea(
            SurveyArea surveyArea,
            List<PlaceInPeriod> areaPlaces,
            Map<String, PlaceArea> areaByPlaceKey,
            int minimumVideoCount,
            double risingMultiple) {
        // 영상별 주 번호 (지역 안에서 중복 제거)
        Map<Long, Integer> weekIndexByVideoId = new HashMap<>();
        areaPlaces.forEach(placeInPeriod -> weekIndexByVideoId.putAll(placeInPeriod.weekIndexByVideoId()));
        int[] weeklyCounts = new int[PERIOD_WEEK_COUNT];
        weekIndexByVideoId.values().forEach(weekIndex -> weeklyCounts[weekIndex]++);
        int recentVideoCount = 0;
        int previousVideoCount = 0;
        int recentActiveWeekCount = 0;
        for (int weekIndex = 0; weekIndex < PERIOD_WEEK_COUNT; weekIndex++) {
            if (weekIndex >= PERIOD_WEEK_COUNT - RECENT_WEEK_COUNT) {
                recentVideoCount += weeklyCounts[weekIndex];
                if (weeklyCounts[weekIndex] > 0) {
                    recentActiveWeekCount++;
                }
            } else {
                previousVideoCount += weeklyCounts[weekIndex];
            }
        }
        int videoCount = weekIndexByVideoId.size();
        int comparisonBase = Math.max(previousVideoCount, 1);
        // 급상승 4조건: 이전 4주 최소치, 최근 4주 최소치, 배수, 최근 4주 중 영상 있는 주 수 (이전 0은 "새로 등장"이라 제외)
        boolean isRising = previousVideoCount >= minimumVideoCount
                && recentVideoCount >= RISING_MINIMUM_RECENT_VIDEO_COUNT
                && recentVideoCount >= previousVideoCount * risingMultiple
                && recentActiveWeekCount >= RISING_MINIMUM_RECENT_ACTIVE_WEEK_COUNT;
        int aiEstimatedPlaceCount = (int) areaPlaces.stream()
                .filter(placeInPeriod -> BASIS_AI.equals(areaByPlaceKey.get(placeInPeriod.place().placeKey()).basis()))
                .count();
        return new TrendArea(
                surveyArea.name(), surveyArea.latitude(), surveyArea.longitude(), videoCount,
                Arrays.stream(weeklyCounts).boxed().toList(), recentVideoCount, previousVideoCount,
                roundToOneDecimal((double) recentVideoCount / comparisonBase), isRising,
                countVideosByCategory(areaPlaces), toAreaPlaces(areaPlaces), aiEstimatedPlaceCount,
                toPlaceKeys(areaPlaces));
    }

    // 분류 이름 > 영상 수 (분류마다 영상 중복 없이, 많은 분류부터)
    private Map<String, Integer> countVideosByCategory(List<PlaceInPeriod> areaPlaces) {
        Map<String, Set<Long>> videoIdsByCategory = new HashMap<>();
        for (PlaceInPeriod placeInPeriod : areaPlaces) {
            String category = isBlank(placeInPeriod.place().category())
                    ? UNCATEGORIZED_NAME
                    : placeInPeriod.place().category();
            videoIdsByCategory.computeIfAbsent(category, name -> new HashSet<>())
                    .addAll(placeInPeriod.weekIndexByVideoId().keySet());
        }
        Map<String, Integer> videoCountByCategory = new LinkedHashMap<>();
        videoIdsByCategory.entrySet().stream()
                .sorted(Map.Entry.<String, Set<Long>>comparingByValue(Comparator.comparingInt(Set::size)).reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .forEach(entry -> videoCountByCategory.put(entry.getKey(), entry.getValue().size()));
        return Collections.unmodifiableMap(videoCountByCategory);
    }

    // 영상 많은 순 (같으면 조회수 큰 순)
    private List<AreaPlace> toAreaPlaces(List<PlaceInPeriod> areaPlaces) {
        return areaPlaces.stream()
                .map(placeInPeriod -> new AreaPlace(
                        placeInPeriod.place().placeKey(), placeInPeriod.place().displayName(),
                        placeInPeriod.place().category(), placeInPeriod.weekIndexByVideoId().size(),
                        placeInPeriod.viewCount()))
                .sorted(Comparator.comparingInt(AreaPlace::videoCount).reversed()
                        .thenComparing(Comparator.comparingLong(AreaPlace::viewCount).reversed()))
                .toList();
    }

    private int countDistinctVideos(List<PlaceInPeriod> places) {
        return (int) places.stream()
                .flatMap(placeInPeriod -> placeInPeriod.weekIndexByVideoId().keySet().stream())
                .distinct()
                .count();
    }

    private List<String> toPlaceKeys(List<PlaceInPeriod> places) {
        return places.stream().map(placeInPeriod -> placeInPeriod.place().placeKey()).toList();
    }

    private double roundToOneDecimal(double value) {
        return BigDecimal.valueOf(value).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    private boolean isBlank(String text) {
        return text == null || text.isBlank();
    }

    /** 8주 안 영상만 남긴 장소: 영상 id > 주 번호, 8주 안 영상 조회수 합 */
    private record PlaceInPeriod(OperatorPlace place, Map<Long, Integer> weekIndexByVideoId, long viewCount) {
    }
}
