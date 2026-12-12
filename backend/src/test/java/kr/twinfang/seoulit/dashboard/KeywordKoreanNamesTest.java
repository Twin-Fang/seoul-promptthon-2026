package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.dashboard.WeeklyInsightAggregator.WeeklyInsightSummary;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopFood;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopTheme;
import org.junit.jupiter.api.Test;

/**
 * 주제·음식 집계: 같은 뜻의 영어·한국어 표기는 한국어 이름 하나로 합쳐 영상 수를 셈
 */
class KeywordKoreanNamesTest {

    private final WeeklyInsightAggregator aggregator = new WeeklyInsightAggregator(new ObjectMapper());

    private static String insightJson(String themesJson, String foodsJson) {
        return "{\"summary\":\"\",\"themes\":" + themesJson + ",\"hashtags\":[],\"foods\":" + foodsJson + ",\"tips\":[]}";
    }

    @Test
    void mergesEnglishAndKoreanNamesIgnoringCaseAndSpacing() {
        Map<Long, String> insights = Map.of(
                1L, insightJson("[\"cafe\",\"Shopping\"]", "[]"),
                2L, insightJson("[\"카페 투어\",\"쇼핑\"]", "[]"),
                3L, insightJson("[\" Cafe Hopping \",\"food\"]", "[]"),
                4L, insightJson("[\"음식\"]", "[]"));

        WeeklyInsightSummary summary = aggregator.aggregateInsights(insights);

        assertThat(summary.topThemes()).containsExactly(
                new TopTheme("카페 투어", 3), new TopTheme("쇼핑", 2), new TopTheme("음식", 2));
    }

    @Test
    void countsAVideoOnceWhenItHasBothEnglishAndKoreanNamesOfTheSameMeaning() {
        Map<Long, String> insights = Map.of(1L, insightJson("[\"cafe\",\"카페 투어\"]", "[]"));

        assertThat(aggregator.aggregateInsights(insights).topThemes()).containsExactly(new TopTheme("카페 투어", 1));
    }

    @Test
    void mergesFoodsAndKeepsUnknownNamesAsTheyAre() {
        Map<Long, String> insights = Map.of(
                1L, insightJson("[]", "[{\"name\":\"Tteokbokki\",\"placeName\":\"\"},{\"name\":\"Pizza\",\"placeName\":\"\"}]"),
                2L, insightJson("[]", "[{\"name\":\"떡볶이\",\"placeName\":\"\"}]"));

        List<TopFood> topFoods = aggregator.aggregateInsights(insights).topFoods();

        assertThat(topFoods).containsExactly(new TopFood("떡볶이", 2), new TopFood("pizza", 1));
    }

    @Test
    void mergesEnglishNamesSeenInProductionIntoKorean() {
        Map<Long, String> insights = Map.of(
                1L, insightJson("[\"korean food\",\"bagel\"]", "[{\"name\":\"Korean BBQ\",\"placeName\":\"\"}]"),
                2L, insightJson("[\"한식\",\"베이글\"]", "[]"));

        WeeklyInsightSummary summary = aggregator.aggregateInsights(insights);

        assertThat(summary.topThemes()).containsExactly(new TopTheme("베이글", 2), new TopTheme("한식", 2));
        assertThat(summary.topFoods()).containsExactly(new TopFood("바비큐", 1));
    }
}
