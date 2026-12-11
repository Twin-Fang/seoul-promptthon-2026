package kr.twinfang.seoulit.timeline;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.common.ClientKeyResolver;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 타임라인 API: 쇼츠 링크 > 구간별 장면·장소 (저장 결과 우선, 영상 분석은 무거움)
 */
@RestController
@RequestMapping("/api/timeline")
@RequiredArgsConstructor
public class TimelineController {

    private final TimelineCacheService timelineCacheService;
    private final RequestRateLimiter requestRateLimiter;

    @PostMapping
    public TimelineResponse analyzeTimeline(@RequestBody TimelineRequest timelineRequest, HttpServletRequest request) {
        requestRateLimiter.checkRequestAllowed(request);
        return timelineCacheService.analyze(timelineRequest, ClientKeyResolver.toClientKey(request));
    }
}
