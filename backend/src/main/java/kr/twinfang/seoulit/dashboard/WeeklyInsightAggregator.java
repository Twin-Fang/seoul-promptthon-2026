package kr.twinfang.seoulit.dashboard;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import kr.twinfang.seoulit.common.KeywordKoreanNames;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopFood;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopTheme;
import kr.twinfang.seoulit.extraction.VideoInsight;
import kr.twinfang.seoulit.extraction.VideoInsight.FoodMention;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 주간 테마·음식 집계: 영상별 요약 정보(S2 insight) > 한국어 이름으로 합친 테마·음식이 나온 영상 수 > 많은 순 상위 10개
 * 같은 영상을 여러 번 분석해도 영상 1개로 계산 (가장 최근 분석의 요약 정보 사용)
 */
@Component
@RequiredArgsConstructor
public class WeeklyInsightAggregator {

    public static final int MAXIMUM_TOP_ITEM_COUNT = 10;

    private final ObjectMapper objectMapper;

    /**
     * 영상 ID > 그 영상의 가장 최근 요약 정보 JSON (분석 시각 오름차순으로 넣어 뒤의 값이 남게 함)
     */
    public WeeklyInsightSummary aggregateInsights(Map<Long, String> latestInsightJsonByVideoId) {
        Map<String, Integer> videoCountByTheme = new HashMap<>();
        Map<String, Integer> videoCountByFood = new HashMap<>();
        for (String insightJson : latestInsightJsonByVideoId.values()) {
            VideoInsight videoInsight = readInsight(insightJson);
            if (videoInsight == null) {
                continue;
            }
            countOncePerVideo(videoInsight.themes(), Function.identity(), videoCountByTheme);
            countOncePerVideo(videoInsight.foods(), FoodMention::name, videoCountByFood);
        }
        return new WeeklyInsightSummary(
                toTopItems(videoCountByTheme).entrySet().stream()
                        .map(entry -> new TopTheme(entry.getKey(), entry.getValue()))
                        .toList(),
                toTopItems(videoCountByFood).entrySet().stream()
                        .map(entry -> new TopFood(entry.getKey(), entry.getValue()))
                        .toList());
    }

    // 한 영상 안의 같은 값은 1번만 계산 (같은 뜻의 영어·한국어 표기는 한국어 이름 하나로 합친 뒤 비교)
    private <T> void countOncePerVideo(
            List<T> items, Function<T, String> nameReader, Map<String, Integer> videoCountByName) {
        if (items == null) {
            return;
        }
        Set<String> namesInVideo = new LinkedHashSet<>();
        for (T item : items) {
            String name = item == null ? null : nameReader.apply(item);
            if (name != null && !name.isBlank()) {
                namesInVideo.add(KeywordKoreanNames.toAggregationName(name));
            }
        }
        namesInVideo.forEach(name -> videoCountByName.merge(name, 1, Integer::sum));
    }

    // 영상 수 많은 순 > 이름순, 상위 10개
    private Map<String, Integer> toTopItems(Map<String, Integer> videoCountByName) {
        Map<String, Integer> topItems = new LinkedHashMap<>();
        videoCountByName.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(MAXIMUM_TOP_ITEM_COUNT)
                .forEach(entry -> topItems.put(entry.getKey(), entry.getValue()));
        return topItems;
    }

    private VideoInsight readInsight(String insightJson) {
        if (insightJson == null || insightJson.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readValue(insightJson, VideoInsight.class);
        } catch (JsonProcessingException exception) {
            return null;
        }
    }

    public record WeeklyInsightSummary(List<TopTheme> topThemes, List<TopFood> topFoods) {
    }
}
