package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.ProcessingSummary;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.StringJoiner;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 주간 리포트 내려받기: 순위표 CSV(UTF-8 BOM), 보고서 초안 Markdown
 * 분류는 한국어 이름, 언어는 Markdown만 한국어 이름 (CSV는 가공용이라 코드 유지), Markdown 문구는 대시보드 화면과 같게
 */
@Service
@RequiredArgsConstructor
public class ReportExportService {

    // 엑셀이 한글을 깨지 않게 하는 UTF-8 BOM
    private static final String UTF8_BYTE_ORDER_MARK = "﻿";
    private static final String CSV_LINE_SEPARATOR = "\r\n";
    private static final String CSV_HEADER =
            "rank,placeKey,displayName,category,interestScore,videoCount,submittedCount,isInVisitSeoul,"
                    + "missingLanguages,languageShare";
    // 셀 첫 글자가 이 문자면 스프레드시트가 수식으로 실행함
    private static final String CSV_FORMULA_TRIGGER_CHARACTERS = "=+-@\t\r";
    private static final String LIST_VALUE_DELIMITER = " ";
    // Markdown 시각 표기 (서울 시간): 2026-11-25 17:26
    private static final DateTimeFormatter MARKDOWN_TIMESTAMP_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final WeeklyReportService weeklyReportService;

    public byte[] exportRankingCsv(LocalDate weekStart) {
        WeeklyReportResponse weeklyReport = weeklyReportService.buildWeeklyReport(weekStart);
        StringJoiner csvLines = new StringJoiner(CSV_LINE_SEPARATOR, UTF8_BYTE_ORDER_MARK, CSV_LINE_SEPARATOR);
        csvLines.add(CSV_HEADER);
        weeklyReport.topPlaces().forEach(topPlace -> csvLines.add(toCsvLine(topPlace)));
        return csvLines.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] exportReportMarkdown(LocalDate weekStart) {
        WeeklyReportResponse weeklyReport = weeklyReportService.buildWeeklyReport(weekStart);
        StringBuilder markdown = new StringBuilder();
        appendOverview(markdown, weeklyReport);
        appendRankingTable(markdown, weeklyReport);
        appendMissingPlaces(markdown, weeklyReport);
        appendLanguageGaps(markdown, weeklyReport);
        appendThemesAndFoods(markdown, weeklyReport);
        appendProcessingSummary(markdown, weeklyReport.processingSummary());
        return markdown.toString().getBytes(StandardCharsets.UTF_8);
    }

    private String toCsvLine(TopPlace topPlace) {
        return String.join(",",
                String.valueOf(topPlace.rank()),
                escapeCsvCell(topPlace.placeKey()),
                escapeCsvCell(topPlace.displayName()),
                escapeCsvCell(KoreanCodeLabels.toCategoryName(topPlace.category())),
                String.valueOf(topPlace.interestScore()),
                String.valueOf(topPlace.videoCount()),
                String.valueOf(topPlace.submittedCount()),
                String.valueOf(topPlace.isInVisitSeoul()),
                escapeCsvCell(String.join(LIST_VALUE_DELIMITER, topPlace.missingLanguages())),
                escapeCsvCell(formatLanguageShare(topPlace.languageShare())));
    }

    // 수식 실행 방지(앞에 ' 추가) > 따옴표 이스케이프 > 따옴표로 감싸기
    private String escapeCsvCell(String cellText) {
        String safeText = cellText == null ? "" : cellText;
        if (!safeText.isEmpty() && CSV_FORMULA_TRIGGER_CHARACTERS.indexOf(safeText.charAt(0)) >= 0) {
            safeText = "'" + safeText;
        }
        return "\"" + safeText.replace("\"", "\"\"") + "\"";
    }

    private String formatLanguageShare(Map<String, Double> languageShare) {
        return languageShare.entrySet().stream()
                .map(entry -> entry.getKey() + ":" + entry.getValue())
                .collect(Collectors.joining(LIST_VALUE_DELIMITER));
    }

    private void appendOverview(StringBuilder markdown, WeeklyReportResponse weeklyReport) {
        WeeklyReportResponse.VideoCounts videoCounts = weeklyReport.videoCounts();
        markdown.append("# 서울릿 주간 리포트 (").append(weeklyReport.weekStart()).append(" ~ ")
                .append(weeklyReport.weekEnd()).append(")\n\n");
        markdown.append("- 분석 영상: ").append(videoCounts.total()).append("개 (수집 ")
                .append(videoCounts.collected()).append(", 샘플 ").append(videoCounts.sample())
                .append(", 여행자 제출 ").append(videoCounts.submitted()).append(")\n");
        markdown.append("- 언어별: ").append(formatCountByLanguage(videoCounts.byLanguage())).append("\n");
        if (weeklyReport.foundationDataStatus() != null) {
            markdown.append("- 재단 데이터 기준 시각: ")
                    .append(formatTimestamp(weeklyReport.foundationDataStatus().lastSyncedAt())).append("\n");
        }
        markdown.append("- 관심점수 계산식: `").append(weeklyReport.interestScoreFormula()).append("`\n\n");
    }

    private void appendRankingTable(StringBuilder markdown, WeeklyReportResponse weeklyReport) {
        markdown.append("## 관심 장소 순위\n\n");
        if (weeklyReport.topPlaces().isEmpty()) {
            markdown.append("이 주에 집계된 장소가 없습니다.\n\n");
            return;
        }
        markdown.append("| 순위 | 장소 | 분류 | 관심점수 | 영상 수 | 여행자 제출 | 공식 데이터 | 언어 공백 |\n");
        markdown.append("|---|---|---|---|---|---|---|---|\n");
        weeklyReport.topPlaces().forEach(topPlace -> markdown
                .append("| ").append(topPlace.rank())
                .append(" | ").append(escapeMarkdownCell(topPlace.displayName()))
                .append(" | ").append(escapeMarkdownCell(KoreanCodeLabels.toCategoryName(topPlace.category())))
                .append(" | ").append(topPlace.interestScore())
                .append(" | ").append(topPlace.videoCount())
                .append(" | ").append(topPlace.submittedCount())
                .append(" | ").append(topPlace.isInVisitSeoul() ? "일치" : "찾지 못함")
                .append(" | ").append(formatLanguages(topPlace.missingLanguages()))
                .append(" |\n"));
        markdown.append("\n");
    }

    private void appendMissingPlaces(StringBuilder markdown, WeeklyReportResponse weeklyReport) {
        markdown.append("## 자동 대조에서 찾지 못한 곳\n\n");
        if (weeklyReport.missingFromVisitSeoul().isEmpty()) {
            markdown.append("없습니다.\n\n");
            return;
        }
        weeklyReport.missingFromVisitSeoul().forEach(missingPlace -> markdown
                .append("- ").append(escapeMarkdownCell(missingPlace.displayName()))
                .append(" (관심점수 ").append(missingPlace.interestScore())
                .append(", 영상 ").append(missingPlace.videoCount()).append("개)\n"));
        markdown.append("\n\"찾지 못함\"은 공식 데이터에 없다는 뜻이 아니라 자동 대조가 실패했다는 뜻입니다. 확인 후 판단하세요.\n\n");
    }

    private void appendLanguageGaps(StringBuilder markdown, WeeklyReportResponse weeklyReport) {
        markdown.append("## 관심 높은데 언어판이 빈 곳\n\n");
        if (weeklyReport.languageGaps().isEmpty()) {
            markdown.append("없습니다.\n");
            return;
        }
        weeklyReport.languageGaps().forEach(languageGap -> markdown
                .append("- ").append(escapeMarkdownCell(languageGap.displayName()))
                .append(": ").append(formatLanguages(languageGap.missingLanguages()))
                .append(" (관심점수 ").append(languageGap.interestScore()).append(")\n"));
    }

    private void appendThemesAndFoods(StringBuilder markdown, WeeklyReportResponse weeklyReport) {
        markdown.append("\n## 많이 나온 주제\n\n");
        if (weeklyReport.topThemes().isEmpty()) {
            markdown.append("없습니다.\n");
        }
        weeklyReport.topThemes().forEach(topTheme -> markdown
                .append("- ").append(escapeMarkdownCell(topTheme.theme()))
                .append(" (영상 ").append(topTheme.videoCount()).append("개)\n"));
        markdown.append("\n## 많이 나온 음식\n\n");
        if (weeklyReport.topFoods().isEmpty()) {
            markdown.append("없습니다.\n");
        }
        weeklyReport.topFoods().forEach(topFood -> markdown
                .append("- ").append(escapeMarkdownCell(topFood.name()))
                .append(" (영상 ").append(topFood.videoCount()).append("개)\n"));
    }

    private void appendProcessingSummary(StringBuilder markdown, ProcessingSummary processingSummary) {
        markdown.append("\n## 처리 요약\n\n");
        markdown.append("- 분석 ").append(processingSummary.analyzedVideoCount()).append("건, 건당 평균 ")
                .append(processingSummary.averageSecondsPerVideo()).append("초\n");
        markdown.append("- 토큰: 입력 ").append(processingSummary.inputTokens()).append(", 출력 ")
                .append(processingSummary.outputTokens()).append("\n");
        markdown.append("- 추정 비용(토큰 수 × 설정 단가): $").append(processingSummary.estimatedCostUsd())
                .append(" (건당 $").append(processingSummary.estimatedCostUsdPerVideo()).append(")\n");
        markdown.append("- 수작업 절감 추정: ").append(processingSummary.estimatedManualMinutesSaved())
                .append("분 (가정: 영상 1개를 사람이 보고 옮겨 적는 데 ")
                .append(processingSummary.manualMinutesPerVideoAssumption()).append("분, 측정값 아님)\n");
    }

    // 서울 시간 yyyy-MM-dd HH:mm (값이 없으면 "-")
    private String formatTimestamp(OffsetDateTime timestamp) {
        return timestamp == null
                ? "-"
                : timestamp.atZoneSameInstant(SeoulTime.ZONE_ID).format(MARKDOWN_TIMESTAMP_FORMATTER);
    }

    private String formatCountByLanguage(Map<String, Integer> countByLanguage) {
        return countByLanguage.isEmpty()
                ? "-"
                : countByLanguage.entrySet().stream()
                        .map(entry -> KoreanCodeLabels.toLanguageName(entry.getKey()) + " " + entry.getValue())
                        .collect(Collectors.joining(", "));
    }

    private String formatLanguages(List<String> languages) {
        return languages.isEmpty()
                ? "-"
                : languages.stream().map(KoreanCodeLabels::toLanguageName).collect(Collectors.joining(", "));
    }

    // 표·서식이 깨지지 않게 마크다운 기호 무력화
    private String escapeMarkdownCell(String cellText) {
        if (cellText == null) {
            return "";
        }
        return cellText.replaceAll("([|\\\\`*_\\[\\]<>#])", "\\\\$1").replaceAll("[\\r\\n]+", " ");
    }
}
