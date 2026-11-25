package kr.twinfang.seoulit.dashboard;

import kr.twinfang.seoulit.dashboard.ReportSummaryService.WeeklySummary;
import java.time.LocalDate;
import java.util.List;
import kr.twinfang.seoulit.dashboard.PlaceMentionReviewService.MismatchRequest;
import kr.twinfang.seoulit.dashboard.PlaceMentionReviewService.MismatchResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 재단 대시보드 API: 인증, 주간 리포트, 요약, 내려받기, 수집, 오매칭 표시, 엔진 상태
 * auth-status·login 외에는 AdminAuthInterceptor가 X-Admin-Token 검증
 */
@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private static final MediaType CSV_MEDIA_TYPE = MediaType.parseMediaType("text/csv;charset=UTF-8");
    private static final MediaType MARKDOWN_MEDIA_TYPE = MediaType.parseMediaType("text/markdown;charset=UTF-8");
    // 내려받기 파일명: seoulit-weekly-report-{주 시작일}.{csv|md}
    private static final String EXPORT_FILE_NAME_FORMAT = "seoulit-weekly-report-%s.%s";

    private final AdminAuthService adminAuthService;
    private final WeeklyReportService weeklyReportService;
    private final ReportSummaryService reportSummaryService;
    private final ReportExportService reportExportService;
    private final VideoCollectionService videoCollectionService;
    private final PlaceMentionReviewService placeMentionReviewService;
    private final EngineStatusService engineStatusService;

    @GetMapping("/auth-status")
    public AuthStatusResponse findAuthStatus() {
        return new AuthStatusResponse(adminAuthService.isPasswordRequired());
    }

    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest loginRequest) {
        return new LoginResponse(adminAuthService.login(loginRequest.password()));
    }

    @GetMapping("/weekly-report")
    public WeeklyReportResponse findWeeklyReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return weeklyReportService.buildWeeklyReport(weekStart);
    }

    @PostMapping("/weekly-report/summary")
    public SummaryResponse summarizeWeeklyReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        WeeklySummary weeklySummary = reportSummaryService.summarizeWeeklyReport(weekStart);
        return new SummaryResponse(weeklySummary.summaryLines(), weeklySummary.isTemplateSummary());
    }

    @GetMapping("/weekly-report.csv")
    public ResponseEntity<byte[]> downloadRankingCsv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return buildDownloadResponse(reportExportService.exportRankingCsv(weekStart), CSV_MEDIA_TYPE, weekStart, "csv");
    }

    @GetMapping("/weekly-report.md")
    public ResponseEntity<byte[]> downloadReportMarkdown(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return buildDownloadResponse(
                reportExportService.exportReportMarkdown(weekStart), MARKDOWN_MEDIA_TYPE, weekStart, "md");
    }

    @PostMapping("/collections")
    public CollectionResponse collectVideos(@RequestBody CollectionRequest collectionRequest) {
        return videoCollectionService.collect(collectionRequest.source());
    }

    @PostMapping("/place-mentions/{placeMentionId}/mismatch")
    public MismatchResponse markMismatch(
            @PathVariable Long placeMentionId, @RequestBody MismatchRequest mismatchRequest) {
        return placeMentionReviewService.markMismatch(placeMentionId, mismatchRequest);
    }

    @GetMapping("/engine-status")
    public EngineStatusResponse findEngineStatus() {
        return engineStatusService.findEngineStatus();
    }

    private ResponseEntity<byte[]> buildDownloadResponse(
            byte[] fileContent, MediaType mediaType, LocalDate requestedWeekStart, String fileExtension) {
        String fileName = EXPORT_FILE_NAME_FORMAT.formatted(
                weeklyReportService.resolveWeekStart(requestedWeekStart), fileExtension);
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(fileName).build().toString())
                .body(fileContent);
    }

    public record AuthStatusResponse(boolean isPasswordRequired) {
    }

    public record LoginRequest(String password) {
    }

    public record LoginResponse(String token) {
    }

    /**
     * 요약 응답 (isTemplateSummary: Claude 실패로 고정 문형 요약을 돌려줬으면 true)
     */
    public record SummaryResponse(List<String> summaryLines, boolean isTemplateSummary) {
    }

    /**
     * 수집 요청 (source: SAMPLE 또는 YOUTUBE)
     */
    public record CollectionRequest(String source) {
    }
}
