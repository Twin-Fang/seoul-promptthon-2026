package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.dashboard.ReportSummaryService.WeeklySummary;
import kr.twinfang.seoulit.dashboard.WeeklyInsightAggregator.WeeklyInsightSummary;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.LanguageGap;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.MissingPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.ProcessingSummary;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopFood;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopTheme;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.VideoCounts;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import org.junit.jupiter.api.Test;

class DashboardExpansionTest {

    private final ProcessingSummaryCalculator processingSummaryCalculator =
            new ProcessingSummaryCalculator(ExpansionPropertiesFixture.create());

    // 비용 = 63,000 × 4.0/100만 + 9,000 × 20.0/100만 = 0.252 + 0.18 = 0.432
    @Test
    void calculatesCostFromTokensAndConfiguredPrices() {
        ProcessingSummary processingSummary = processingSummaryCalculator.calculate(18, 79_200, 63_000, 9_000);

        assertThat(processingSummary.averageSecondsPerVideo()).isEqualTo(4.4);
        assertThat(processingSummary.estimatedCostUsd()).isEqualTo(0.43);
        assertThat(processingSummary.estimatedCostUsdPerVideo()).isEqualTo(0.024);
        assertThat(processingSummary.manualMinutesPerVideoAssumption()).isEqualTo(3);
        assertThat(processingSummary.estimatedManualMinutesSaved()).isEqualTo(54);
    }

    @Test
    void returnsZeroAveragesWhenNoVideoWasAnalyzed() {
        ProcessingSummary processingSummary = processingSummaryCalculator.calculate(0, 0, 0, 0);

        assertThat(processingSummary.averageSecondsPerVideo()).isZero();
        assertThat(processingSummary.estimatedCostUsdPerVideo()).isZero();
        assertThat(processingSummary.estimatedManualMinutesSaved()).isZero();
    }

    @Test
    void countsThemesAndFoodsOncePerVideo() {
        Map<Long, String> insightJsonByVideoId = new LinkedHashMap<>();
        insightJsonByVideoId.put(1L, """
                {"summary":null,"themes":["Cafe Hopping","cafe hopping","palace"],"hashtags":[],
                 "foods":[{"name":"egg tart","placeName":"Gamkkotdang"}],"tips":[]}""");
        insightJsonByVideoId.put(2L, """
                {"summary":"x","themes":["cafe hopping"],"hashtags":[],
                 "foods":[{"name":"Egg Tart","placeName":null},{"name":"tteokbokki","placeName":null}],"tips":[]}""");
        insightJsonByVideoId.put(3L, "not json");

        WeeklyInsightSummary insightSummary =
                new WeeklyInsightAggregator(new ObjectMapper()).aggregateInsights(insightJsonByVideoId);

        assertThat(insightSummary.topThemes()).containsExactly(new TopTheme("cafe hopping", 2), new TopTheme("palace", 1));
        assertThat(insightSummary.topFoods()).containsExactly(new TopFood("egg tart", 2), new TopFood("tteokbokki", 1));
    }

    // S7 Claude 실패 > 숫자로 만든 고정 문형 요약, isTemplateSummary = true
    @Test
    void buildsTemplateSummaryWhenLlmSummaryFails() {
        WeeklyReportService weeklyReportService = mock(WeeklyReportService.class);
        ClaudeClient claudeClient = mock(ClaudeClient.class);
        when(weeklyReportService.buildWeeklyReport(any())).thenReturn(createWeeklyReport());
        when(claudeClient.requestStructuredOutput(any(), any())).thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));
        ReportSummaryService reportSummaryService = new ReportSummaryService(
                weeklyReportService, claudeClient, mock(CallLogRecorder.class), new ObjectMapper(),
                new TemplateSummaryBuilder(), new PromptTemplateLoader());

        WeeklySummary weeklySummary = reportSummaryService.summarizeWeeklyReport(null);

        assertThat(weeklySummary.isTemplateSummary()).isTrue();
        assertThat(weeklySummary.summaryLines()).containsExactly(
                "이번 주에 영상 14개를 분석했습니다(영어 8개, 일본어 6개).",
                "관심점수 상위 장소는 감꽃당, 경복궁 순이며, 1위 관심점수는 27.4입니다.",
                "자동 대조에서 찾지 못한 곳은 1곳입니다(예: 성수 카페거리).",
                "관심이 높은데 언어판이 빈 곳은 1곳입니다(예: 감꽃당 - 말레이어).");
    }

    private WeeklyReportResponse createWeeklyReport() {
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        videoCountByLanguage.put("en", 8);
        videoCountByLanguage.put("ja", 6);
        return new WeeklyReportResponse(
                LocalDate.parse("2026-11-23"), LocalDate.parse("2026-11-29"),
                new VideoCounts(14, 0, 12, 2, videoCountByLanguage), null, "formula",
                List.of(createTopPlace(1, "감꽃당", 27.4), createTopPlace(2, "경복궁", 20.1)),
                List.of(new MissingPlace("name:seongsu", "성수 카페거리", 11.2, 1)),
                List.of(new LanguageGap("official:031927", "감꽃당", 27.4, List.of("ms"))),
                List.of(), List.of(), List.of(), processingSummaryCalculator.calculate(14, 100_000, 50_000, 7_000),
                new WeeklyReportResponse.CollectionFunnel(0, 0, 0, 0));
    }

    private TopPlace createTopPlace(int rank, String displayName, double interestScore) {
        return new TopPlace(
                rank, "official:" + rank, displayName, "restaurant", interestScore, 3, 1, Map.of("en", 1.0), true,
                List.of(), List.of());
    }
}
