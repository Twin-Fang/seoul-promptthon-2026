package kr.twinfang.seoulit.dashboard;

import lombok.extern.slf4j.Slf4j;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.common.SeoulitException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.LanguageGap;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.VideoCounts;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import org.springframework.stereotype.Service;

/**
 * S7 리포트 요약: 집계표(숫자와 장소명)만 Claude(도구 없음)에 보내 한국어 3~5줄을 받음
 * 언어·분류는 한국어 이름으로 바꿔 전달 (요약문에 ms 같은 코드가 나오지 않게)
 */
@Slf4j
@Service
public class ReportSummaryService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "report-summary-system.txt";
    private static final String OPERATION_NAME = "summarize_report";
    private static final long MAXIMUM_OUTPUT_TOKENS = 1500;
    // 요약에 넘기는 목록별 최대 행 수
    private static final int MAXIMUM_ROW_COUNT_PER_LIST = 10;
    private static final int MAXIMUM_SUMMARY_LINE_COUNT = 5;
    private static final int MAXIMUM_SUMMARY_LINE_LENGTH = 200;
    private static final String REPORT_OPENING_TAG = "<weekly_report>";
    private static final String REPORT_CLOSING_TAG = "</weekly_report>";
    private static final String EMPTY_WEEK_SUMMARY_LINE = "이번 주에 분석한 영상이 없습니다.";

    private final WeeklyReportService weeklyReportService;
    private final ClaudeClient claudeClient;
    private final CallLogRecorder callLogRecorder;
    private final ObjectMapper objectMapper;
    private final TemplateSummaryBuilder templateSummaryBuilder;
    private final String systemPrompt;

    public ReportSummaryService(
            WeeklyReportService weeklyReportService,
            ClaudeClient claudeClient,
            CallLogRecorder callLogRecorder,
            ObjectMapper objectMapper,
            TemplateSummaryBuilder templateSummaryBuilder,
            PromptTemplateLoader promptTemplateLoader) {
        this.templateSummaryBuilder = templateSummaryBuilder;
        this.weeklyReportService = weeklyReportService;
        this.claudeClient = claudeClient;
        this.callLogRecorder = callLogRecorder;
        this.objectMapper = objectMapper;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 주간 요약 문장: 리포트 집계 > Claude 호출 > 문장 정리 (영상이 없으면 호출 없이 고정 문구, Claude 실패 시 고정 문형 요약)
     */
    public WeeklySummary summarizeWeeklyReport(LocalDate weekStart) {
        WeeklyReportResponse weeklyReport = weeklyReportService.buildWeeklyReport(weekStart);
        if (weeklyReport.videoCounts().total() == 0) {
            return new WeeklySummary(List.of(EMPTY_WEEK_SUMMARY_LINE), false);
        }
        CallTrace callTrace = new CallTrace();
        try {
            ReportSummary reportSummary = claudeClient.requestStructuredOutput(
                    new LlmRequest<>(
                            LlmTask.REPORT_SUMMARY, PipelineStep.S7, OPERATION_NAME, systemPrompt, buildUserMessage(weeklyReport),
                            ReportSummary.class, MAXIMUM_OUTPUT_TOKENS),
                    callTrace);
            List<String> summaryLines = cleanSummaryLines(reportSummary);
            return summaryLines.isEmpty()
                    ? buildTemplateSummary(weeklyReport, callTrace, "llm returned no summary line")
                    : new WeeklySummary(summaryLines, false);
        } catch (SeoulitException llmFailure) {
            return buildTemplateSummary(weeklyReport, callTrace, "llm summary failed");
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            callLogRecorder.saveTrace(callTrace, null);
        }
    }

    // 대체 요약: 집계 숫자로 만든 고정 문형 (대체 동작 기록 포함)
    private WeeklySummary buildTemplateSummary(WeeklyReportResponse weeklyReport, CallTrace callTrace, String reason) {
        callTrace.add(CallRecord.createFallback(PipelineStep.S7, FallbackKind.TEMPLATE_SUMMARY, reason));
        log.warn("[fallback] template summary used : {}", reason);
        return new WeeklySummary(templateSummaryBuilder.buildSummaryLines(weeklyReport), true);
    }

    /**
     * 요약 결과 (isTemplateSummary: Claude 대신 고정 문형으로 만든 요약이면 true)
     */
    public record WeeklySummary(List<String> summaryLines, boolean isTemplateSummary) {
    }

    private List<String> cleanSummaryLines(ReportSummary reportSummary) {
        if (reportSummary == null || reportSummary.summaryLines() == null) {
            return List.of();
        }
        return reportSummary.summaryLines().stream()
                .map(summaryLine -> OutputTextCleaner.clean(summaryLine, MAXIMUM_SUMMARY_LINE_LENGTH))
                .filter(summaryLine -> !summaryLine.isEmpty())
                .limit(MAXIMUM_SUMMARY_LINE_COUNT)
                .toList();
    }

    // 집계 숫자와 장소명만 전달 (근거 구절·영상 제목 같은 원문은 넣지 않음)
    private String buildUserMessage(WeeklyReportResponse weeklyReport) {
        Map<String, Object> reportData = new LinkedHashMap<>();
        reportData.put("weekStart", weeklyReport.weekStart().toString());
        reportData.put("weekEnd", weeklyReport.weekEnd().toString());
        reportData.put("videoCounts", toVideoCountRow(weeklyReport.videoCounts()));
        reportData.put("topPlaces", weeklyReport.topPlaces().stream()
                .limit(MAXIMUM_ROW_COUNT_PER_LIST)
                .map(this::toTopPlaceRow)
                .toList());
        reportData.put("notFoundByAutoMatching", weeklyReport.missingFromVisitSeoul().stream()
                .limit(MAXIMUM_ROW_COUNT_PER_LIST)
                .toList());
        reportData.put("languageGaps", weeklyReport.languageGaps().stream()
                .limit(MAXIMUM_ROW_COUNT_PER_LIST)
                .map(this::toLanguageGapRow)
                .toList());
        try {
            return REPORT_OPENING_TAG + "\n" + objectMapper.writeValueAsString(reportData) + "\n"
                    + REPORT_CLOSING_TAG;
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize weekly report", exception);
        }
    }

    private Map<String, Object> toTopPlaceRow(TopPlace topPlace) {
        Map<String, Object> topPlaceRow = new LinkedHashMap<>();
        topPlaceRow.put("rank", topPlace.rank());
        topPlaceRow.put("displayName", topPlace.displayName());
        topPlaceRow.put("category", KoreanCodeLabels.toCategoryName(topPlace.category()));
        topPlaceRow.put("interestScore", topPlace.interestScore());
        topPlaceRow.put("videoCount", topPlace.videoCount());
        topPlaceRow.put("submittedCount", topPlace.submittedCount());
        topPlaceRow.put("languageShare", toKoreanLanguageKeys(topPlace.languageShare()));
        topPlaceRow.put("isInVisitSeoul", topPlace.isInVisitSeoul());
        topPlaceRow.put("missingLanguages", toKoreanLanguageNames(topPlace.missingLanguages()));
        return topPlaceRow;
    }

    private Map<String, Object> toVideoCountRow(VideoCounts videoCounts) {
        Map<String, Object> videoCountRow = new LinkedHashMap<>();
        videoCountRow.put("total", videoCounts.total());
        videoCountRow.put("collected", videoCounts.collected());
        videoCountRow.put("sample", videoCounts.sample());
        videoCountRow.put("submitted", videoCounts.submitted());
        videoCountRow.put("byLanguage", toKoreanLanguageKeys(videoCounts.byLanguage()));
        return videoCountRow;
    }

    private Map<String, Object> toLanguageGapRow(LanguageGap languageGap) {
        Map<String, Object> languageGapRow = new LinkedHashMap<>();
        languageGapRow.put("displayName", languageGap.displayName());
        languageGapRow.put("interestScore", languageGap.interestScore());
        languageGapRow.put("missingLanguages", toKoreanLanguageNames(languageGap.missingLanguages()));
        return languageGapRow;
    }

    // 언어 코드 키(ms) > 한국어 이름 키(말레이어)
    private <V> Map<String, V> toKoreanLanguageKeys(Map<String, V> valueByLanguageCode) {
        Map<String, V> valueByLanguageName = new LinkedHashMap<>();
        valueByLanguageCode.forEach((languageCode, value) ->
                valueByLanguageName.put(KoreanCodeLabels.toLanguageName(languageCode), value));
        return valueByLanguageName;
    }

    private List<String> toKoreanLanguageNames(List<String> languageCodes) {
        return languageCodes.stream().map(KoreanCodeLabels::toLanguageName).toList();
    }
}
