package kr.twinfang.seoulit.nearby;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.common.ShareRequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 장소 주변 정보 API (조회 전용, IP 해시당 분당 60회 제한)
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class NearbyController {

    private final NearbyService nearbyService;
    private final ShareRequestRateLimiter shareRequestRateLimiter;

    @GetMapping("/places/nearby")
    public NearbyResponse findNearby(
            @RequestParam double latitude, @RequestParam double longitude,
            @RequestParam(defaultValue = "en") String language, HttpServletRequest request) {
        shareRequestRateLimiter.checkRequestAllowed(request);
        return nearbyService.findNearby(latitude, longitude, language);
    }

    @GetMapping("/places/nearby-detail")
    public NearbyDetailResponse findNearbyDetail(
            @RequestParam String placeId,
            @RequestParam(defaultValue = "en") String language, HttpServletRequest request) {
        shareRequestRateLimiter.checkRequestAllowed(request);
        return nearbyService.findNearbyDetail(placeId, language);
    }
}
