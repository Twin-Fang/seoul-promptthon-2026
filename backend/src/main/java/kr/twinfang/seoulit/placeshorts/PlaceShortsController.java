package kr.twinfang.seoulit.placeshorts;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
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

    // 좋아요 목록용: placeKeys 를 반복해서 보내면 키별 쇼츠 수 (영상 중복 제외, 없으면 0)
    @GetMapping("/api/places/shorts-counts")
    public Map<String, Integer> countPlaceShorts(@RequestParam List<String> placeKeys, HttpServletRequest request) {
        placeShortsRateLimiter.checkRequestAllowed(request);
        return placeShortsService.countPlaceShorts(placeKeys);
    }
}
