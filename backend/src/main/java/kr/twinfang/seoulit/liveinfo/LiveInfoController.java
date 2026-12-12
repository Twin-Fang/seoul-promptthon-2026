package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 장소의 실시간 정보 API (조회 전용)
 */
@RestController
@RequestMapping("/api/places")
@RequiredArgsConstructor
public class LiveInfoController {

    private final LiveInfoService liveInfoService;
    private final NowGuideService nowGuideService;
    private final LiveInfoRateLimiter liveInfoRateLimiter;
    private final TransitNameLocalizer transitNameLocalizer;

    @GetMapping("/open-status")
    public OpenStatusResponse findOpenStatus(@RequestParam String contentId, HttpServletRequest request) {
        liveInfoRateLimiter.checkRequestAllowed(request);
        return liveInfoService.findOpenStatus(contentId);
    }

    @GetMapping("/city-now")
    public JsonNode findCityNow(
            @RequestParam double latitude, @RequestParam double longitude, HttpServletRequest request) {
        liveInfoRateLimiter.checkRequestAllowed(request);
        return liveInfoService.findCityNow(latitude, longitude);
    }

    // 지금 상황 카드별 친절 안내 (Claude Haiku, 값이 없으면 빈 안내)
    @GetMapping("/city-now-guide")
    public NowGuide findCityNowGuide(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(defaultValue = "en") String language,
            HttpServletRequest request) {
        liveInfoRateLimiter.checkRequestAllowed(request);
        return nowGuideService.findGuide(latitude, longitude, language);
    }

    @GetMapping("/transit")
    public JsonNode findTransit(
            @RequestParam double latitude, @RequestParam double longitude,
            @RequestParam(defaultValue = "ko") String language, HttpServletRequest request) {
        liveInfoRateLimiter.checkRequestAllowed(request);
        return transitNameLocalizer.localize(
                liveInfoService.findTransit(latitude, longitude), VisitSeoulLanguages.toDataServerLanguage(language));
    }
}
