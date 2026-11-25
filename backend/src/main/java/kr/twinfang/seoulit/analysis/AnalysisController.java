package kr.twinfang.seoulit.analysis;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 여행자 API: 영상 분석, 코스로 묶기
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AnalysisController {

    private final AnalysisService analysisService;
    private final RouteService routeService;
    private final RequestRateLimiter requestRateLimiter;

    /**
     * 영상 분석 (IP 해시당 분당 5회 제한)
     */
    @PostMapping("/analyses")
    public AnalysisResponse analyzeVideo(@RequestBody AnalysisRequest analysisRequest, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return analysisService.analyzeTravelerSubmission(analysisRequest);
    }

    @PostMapping("/routes")
    public RouteResponse planRoute(@RequestBody RouteRequest routeRequest) {
        return routeService.planRoute(routeRequest);
    }
}
