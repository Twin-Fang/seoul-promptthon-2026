package kr.twinfang.seoulit.savedplace;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * 하트 API: 누름·해제(여행자), 집계와 전체 기록 조회(관리자 인증 필요)
 */
@RestController
@RequiredArgsConstructor
public class SavedPlaceController {

    private final SavedPlaceService savedPlaceService;
    private final SavedPlaceReportService savedPlaceReportService;
    private final SavedPlaceRateLimiter savedPlaceRateLimiter;

    @PostMapping("/api/saved-places")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void applySavedPlace(@RequestBody SavedPlaceRequest savedPlaceRequest, HttpServletRequest request) {
        savedPlaceRateLimiter.checkRequestAllowed(request);
        savedPlaceService.apply(savedPlaceRequest);
    }

    // 좋아요 화면: 예전에 눌러 출처가 비어 있는 하트를 채우기 위한 조회 (토큰은 본문으로만)
    @PostMapping("/api/saved-places/origins")
    public List<SavedPlaceOriginResponse> findOrigins(
            @RequestBody SavedPlaceOriginsRequest originsRequest, HttpServletRequest request) {
        savedPlaceRateLimiter.checkRequestAllowed(request);
        return savedPlaceService.findOrigins(originsRequest);
    }

    // days: 최근 며칠 (없으면 전체), category: ATTRACTION, RESTAURANT, EVENT (없으면 전체)
    @GetMapping("/api/admin/saved-places/statistics")
    public SavedPlaceStatisticsResponse findStatistics(
            @RequestParam(required = false) Integer days,
            @RequestParam(required = false) SavedPlaceCategory category) {
        return savedPlaceReportService.findStatistics(days, category);
    }

    @GetMapping("/api/admin/saved-places")
    public SavedPlaceRecordsResponse findRecords(
            @RequestParam(required = false) Integer days,
            @RequestParam(required = false) SavedPlaceCategory category,
            @RequestParam(defaultValue = "0") int page) {
        return savedPlaceReportService.findRecords(days, category, page);
    }
}
