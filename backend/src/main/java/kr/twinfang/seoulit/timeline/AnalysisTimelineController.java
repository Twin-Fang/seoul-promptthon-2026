package kr.twinfang.seoulit.timeline;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.RealtimeRefresher;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.ClientKeyResolver;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 분석 결과에 타임라인 더하기 API (분석 요청과 같은 제한)
 */
@RestController
@RequiredArgsConstructor
public class AnalysisTimelineController {

    private final AnalysisTimelineService analysisTimelineService;
    private final RequestRateLimiter requestRateLimiter;
    private final SavedAnalysisResultService savedAnalysisResultService;
    private final AnalysisCostLimiter analysisCostLimiter;
    private final RealtimeRefresher realtimeRefresher;

    @PostMapping("/api/analyses/shared/{shareId}/timeline")
    public AnalysisResponse addTimeline(@PathVariable String shareId, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        // 저장된 타임라인이 있으면 분석 서버를 부르지 않으므로 상한에 넣지 않음
        if (savedAnalysisResultService.findSharedResult(shareId).timeline() == null) {
            analysisCostLimiter.acquire(ClientKeyResolver.toClientKey(request));
        }
        return realtimeRefresher.refresh(analysisTimelineService.addTimeline(shareId));
    }
}
