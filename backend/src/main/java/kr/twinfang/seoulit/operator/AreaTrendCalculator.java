package kr.twinfang.seoulit.operator;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaTrend;
import kr.twinfang.seoulit.operator.OperatorResponses.OutsideArea;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import org.springframework.stereotype.Component;

/**
 * 지역별 쇼츠 비율과 떠오르는 곳 계산. 장소가 어느 지역인지는 데이터 서버의 판정을 그대로 쓰고 여기서 정하지 않음
 * 영상은 지역마다 한 번만 셈 (한 영상에서 같은 지역의 장소가 여러 곳이어도 1)
 */
@Component
public class AreaTrendCalculator {

    private static final String STATUS_OK = "ok";
    private static final String STATUS_OUTSIDE = "outside";
    private static final String STATUS_UNDETERMINED = "undetermined";
    private static final String BASIS_AI = "ai";
    private static final double PERCENT = 100.0;

    public AreaTrend calculate(
            List<OperatorPlace> places,
            Map<String, PlaceArea> areaByPlaceKey,
            List<SurveyArea> surveyAreas,
            long totalVideoCount,
            int minimumVideoCount,
            double risingMultiple) {
        Set<String> surveyAreaNames = surveyAreas.stream().map(SurveyArea::name).collect(Collectors.toSet());
        Map<String, List<OperatorPlace>> placesBySurveyAreaName = new LinkedHashMap<>();
        Map<String, List<OperatorPlace>> placesByOutsideName = new LinkedHashMap<>();
        int pendingPlaceCount = 0;
        for (OperatorPlace place : places) {
            PlaceArea placeArea = areaByPlaceKey.get(place.placeKey());
            if (isPending(placeArea)) {
                pendingPlaceCount++;
            } else if (STATUS_OK.equals(placeArea.status()) && surveyAreaNames.contains(placeArea.areaName())) {
                placesBySurveyAreaName.computeIfAbsent(placeArea.areaName(), name -> new ArrayList<>())
                        .add(place);
            } else if (STATUS_OUTSIDE.equals(placeArea.status()) && !isBlank(placeArea.outsideName())) {
                placesByOutsideName.computeIfAbsent(placeArea.outsideName(), name -> new ArrayList<>())
                        .add(place);
            }
            // undetermined, 조사에 없는 이름의 ok, 이름 없는 outside는 어디에도 세지 않음
        }

        List<TrendArea> trendAreas = surveyAreas.stream()
                .map(surveyArea -> createTrendArea(
                        surveyArea, placesBySurveyAreaName.getOrDefault(surveyArea.name(), List.of()),
                        areaByPlaceKey, totalVideoCount, minimumVideoCount, risingMultiple))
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

    private TrendArea createTrendArea(
            SurveyArea surveyArea,
            List<OperatorPlace> areaPlaces,
            Map<String, PlaceArea> areaByPlaceKey,
            long totalVideoCount,
            int minimumVideoCount,
            double risingMultiple) {
        int videoCount = countDistinctVideos(areaPlaces);
        double shortsRate = totalVideoCount > 0 ? videoCount * PERCENT / totalVideoCount : 0;
        double multiple = surveyArea.visitRate() > 0 ? shortsRate / surveyArea.visitRate() : 0;
        boolean isRising = totalVideoCount > 0
                && videoCount >= minimumVideoCount
                && shortsRate >= surveyArea.visitRate() * risingMultiple;
        int aiEstimatedPlaceCount = (int) areaPlaces.stream()
                .filter(place -> BASIS_AI.equals(areaByPlaceKey.get(place.placeKey()).basis()))
                .count();
        return new TrendArea(
                surveyArea.name(), surveyArea.latitude(), surveyArea.longitude(), surveyArea.visitRate(),
                videoCount, roundToOneDecimal(shortsRate), roundToOneDecimal(multiple), isRising,
                aiEstimatedPlaceCount, toPlaceKeys(areaPlaces));
    }

    private int countDistinctVideos(List<OperatorPlace> places) {
        return (int) places.stream().flatMap(place -> place.videoIds().stream()).distinct().count();
    }

    private List<String> toPlaceKeys(List<OperatorPlace> places) {
        return places.stream().map(OperatorPlace::placeKey).toList();
    }

    private double roundToOneDecimal(double value) {
        return BigDecimal.valueOf(value).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    private boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
