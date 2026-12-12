package kr.twinfang.seoulit.inspiration;

import java.time.Duration;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 홈 추천 버튼용 조회 (여행자 공개 API, 저장된 인기 쇼츠 결과)
 */
@RestController
@RequiredArgsConstructor
public class InspirationController {

    // 브라우저·중간 캐시 보관 시간 (5분)
    private static final Duration BROWSER_CACHE_DURATION = Duration.ofMinutes(5);

    private final InspirationService inspirationService;

    // language: 화면 언어 코드 (없으면 en)
    @GetMapping("/api/inspirations")
    public ResponseEntity<List<Inspiration>> findInspirations(
            @RequestParam(required = false) String language) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(BROWSER_CACHE_DURATION).cachePublic())
                .body(inspirationService.findInspirations(language));
    }
}
