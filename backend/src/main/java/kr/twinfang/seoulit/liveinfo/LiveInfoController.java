package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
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
    private final LiveInfoRateLimiter liveInfoRateLimiter;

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

    @GetMapping("/transit")
    public JsonNode findTransit(
            @RequestParam double latitude, @RequestParam double longitude, HttpServletRequest request) {
        liveInfoRateLimiter.checkRequestAllowed(request);
        return liveInfoService.findTransit(latitude, longitude);
    }
}
