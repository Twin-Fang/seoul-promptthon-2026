package kr.twinfang.seoulit.placeshorts;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 결과 화면의 "이 장소가 나온 다른 쇼츠" 조회 (여행자 공개 API)
 */
@RestController
@RequiredArgsConstructor
public class PlaceShortsController {

    private final PlaceShortsService placeShortsService;
    private final PlaceShortsRateLimiter placeShortsRateLimiter;

    // placeKey: official:{baseId} 또는 name:{정규화한 이름}, excludeVideoId: 지금 보고 있는 YouTube 영상 ID
    @GetMapping("/api/places/{placeKey}/shorts")
    public List<PlaceShort> findPlaceShorts(
            @PathVariable String placeKey,
            @RequestParam(required = false) String excludeVideoId,
            HttpServletRequest request) {
        placeShortsRateLimiter.checkRequestAllowed(request);
        return placeShortsService.findPlaceShorts(placeKey, excludeVideoId);
    }
}
