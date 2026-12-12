package kr.twinfang.seoulit.timeline;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.RealtimeRefresher;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 분석 결과에 타임라인 더하기 API: 분당 요청 제한만 적용
 * 새 분석이 이미 클라이언트별 상한을 썼으므로 다시 세지 않음 (같은 공유 ID의 동시 실행은 서비스가 1건으로 묶음) (#422)
 */
@RestController
@RequiredArgsConstructor
public class AnalysisTimelineController {

    private final AnalysisTimelineService analysisTimelineService;
    private final RequestRateLimiter requestRateLimiter;
    private final RealtimeRefresher realtimeRefresher;

    @PostMapping("/api/analyses/shared/{shareId}/timeline")
    public AnalysisResponse addTimeline(@PathVariable String shareId, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return realtimeRefresher.refresh(analysisTimelineService.addTimeline(shareId));
    }
}
