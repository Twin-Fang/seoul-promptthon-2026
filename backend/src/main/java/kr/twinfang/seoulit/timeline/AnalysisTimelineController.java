package kr.twinfang.seoulit.timeline;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 분석 결과에 타임라인 더하기 API (분석 요청과 같은 IP 해시당 분당 5회 제한)
 */
@RestController
@RequiredArgsConstructor
public class AnalysisTimelineController {

    private final AnalysisTimelineService analysisTimelineService;
    private final RequestRateLimiter requestRateLimiter;

    @PostMapping("/api/analyses/shared/{shareId}/timeline")
    public AnalysisResponse addTimeline(@PathVariable String shareId, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return analysisTimelineService.addTimeline(shareId);
    }
}
