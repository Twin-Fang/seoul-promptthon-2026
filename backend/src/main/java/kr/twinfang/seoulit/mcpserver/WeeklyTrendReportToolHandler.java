package kr.twinfang.seoulit.mcpserver;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * MCP 도구 weekly_trend_report: 주 시작일 > 주간 리포트 요약 JSON (순위, 찾지 못한 곳, 언어 공백, 테마·음식)
 * 근거 영상 목록·오매칭 관리 정보는 뺌
 */
@Order(2)
@Component
@RequiredArgsConstructor
public class WeeklyTrendReportToolHandler implements McpToolHandler {

    public static final String TOOL_NAME = "weekly_trend_report";
    private static final String TOOL_DESCRIPTION =
            "Weekly report of Seoul places that foreign-language short-form videos are talking about: ranking by"
                    + " interest score, places not found in the official data by auto-matching, and popular places"
                    + " with missing language versions.";
    private static final String MESSAGE_INVALID_WEEK_START = "week_start must be a date in YYYY-MM-DD format.";

    private final WeeklyReportService weeklyReportService;

    @Override
    public McpToolDefinition findDefinition() {
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("week_start", Map.of(
                "type", "string",
                "description", "Any date in the target week, YYYY-MM-DD (default: this week, Asia/Seoul)"));
        Map<String, Object> inputSchema = new LinkedHashMap<>();
        inputSchema.put("type", "object");
        inputSchema.put("properties", properties);
        inputSchema.put("additionalProperties", false);
        return new McpToolDefinition(TOOL_NAME, TOOL_DESCRIPTION, inputSchema);
    }

    @Override
    public Object callTool(JsonNode toolArguments) {
        return toToolOutput(weeklyReportService.buildWeeklyReport(parseWeekStart(toolArguments.path("week_start"))));
    }

    static LocalDate parseWeekStart(JsonNode weekStartNode) {
        if (weekStartNode.isMissingNode() || weekStartNode.isNull() || weekStartNode.asText().isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(weekStartNode.asText().strip());
        } catch (DateTimeParseException exception) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_INVALID_WEEK_START);
        }
    }

    static Map<String, Object> toToolOutput(WeeklyReportResponse weeklyReport) {
        Map<String, Object> toolOutput = new LinkedHashMap<>();
        toolOutput.put("weekStart", weeklyReport.weekStart().toString());
        toolOutput.put("weekEnd", weeklyReport.weekEnd().toString());
        toolOutput.put("videoCounts", weeklyReport.videoCounts());
        toolOutput.put("interestScoreFormula", weeklyReport.interestScoreFormula());
        toolOutput.put("topPlaces", weeklyReport.topPlaces().stream()
                .map(WeeklyTrendReportToolHandler::toTopPlaceOutput)
                .toList());
        toolOutput.put("missingFromVisitSeoul", weeklyReport.missingFromVisitSeoul());
        toolOutput.put("languageGaps", weeklyReport.languageGaps());
        toolOutput.put("topThemes", weeklyReport.topThemes());
        toolOutput.put("topFoods", weeklyReport.topFoods());
        return toolOutput;
    }

    private static Map<String, Object> toTopPlaceOutput(TopPlace topPlace) {
        Map<String, Object> topPlaceOutput = new LinkedHashMap<>();
        topPlaceOutput.put("rank", topPlace.rank());
        topPlaceOutput.put("placeKey", topPlace.placeKey());
        topPlaceOutput.put("displayName", topPlace.displayName());
        topPlaceOutput.put("category", topPlace.category());
        topPlaceOutput.put("interestScore", topPlace.interestScore());
        topPlaceOutput.put("videoCount", topPlace.videoCount());
        topPlaceOutput.put("languageShare", topPlace.languageShare());
        topPlaceOutput.put("isInVisitSeoul", topPlace.isInVisitSeoul());
        topPlaceOutput.put("missingLanguages", topPlace.missingLanguages());
        return topPlaceOutput;
    }
}
