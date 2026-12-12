package kr.twinfang.seoulit.analysis;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.common.ClientKeyResolver;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import kr.twinfang.seoulit.common.ShareRequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 여행자 API: 영상 분석, 실시간 단계 이벤트 분석, 공유 결과 조회, 코스로 묶기
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AnalysisController {

    private final AnalysisService analysisService;
    private final AnalysisStreamService analysisStreamService;
    private final SavedAnalysisResultService savedAnalysisResultService;
    private final RouteService routeService;
    private final RequestRateLimiter requestRateLimiter;
    private final ShareRequestRateLimiter shareRequestRateLimiter;
    private final RealtimeRefresher realtimeRefresher;
    private final AnalysisPlaceNameLocalizer analysisPlaceNameLocalizer;

    /**
     * 영상 분석 (IP 해시당 분당 요청 제한 + 새로 분석하는 건만 시간·하루 상한)
     */
    @PostMapping("/analyses")
    public AnalysisResponse analyzeVideo(@RequestBody AnalysisRequest analysisRequest, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return analysisPlaceNameLocalizer.localize(analysisService.analyzeTravelerSubmission(
                analysisRequest, PipelineStepListener.NO_OPERATION, ClientKeyResolver.toClientKey(request)));
    }

    /**
     * 영상 분석 + 단계 이벤트 (SSE: step 여러 건 > result 또는 error 1건, 같은 제한)
     */
    @PostMapping(value = "/analyses/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamVideoAnalysis(@RequestBody AnalysisRequest analysisRequest, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return analysisStreamService.streamAnalysis(analysisRequest, ClientKeyResolver.toClientKey(request));
    }

    /**
     * 공유 결과 조회 (공유 ID로만 조회, 순번 ID 조회는 제공하지 않음, IP 해시당 분당 60회 제한)
     */
    @GetMapping("/analyses/shared/{shareId}")
    public AnalysisResponse findSharedAnalysis(@PathVariable String shareId, HttpServletRequest request) {
        shareRequestRateLimiter.checkRequestAllowed(request);
        return analysisPlaceNameLocalizer.localize(
                realtimeRefresher.refresh(savedAnalysisResultService.findSharedResult(shareId)));
    }

    @PostMapping("/routes")
    public RouteResponse planRoute(@RequestBody RouteRequest routeRequest) {
        return routeService.planRoute(routeRequest);
    }
}
