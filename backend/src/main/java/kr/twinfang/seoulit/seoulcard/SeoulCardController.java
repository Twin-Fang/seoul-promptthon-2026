package kr.twinfang.seoulit.seoulcard;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import kr.twinfang.seoulit.common.ShareRequestRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 서울 소식 카드 API (조회 전용, IP 해시당 분당 60회 제한)
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SeoulCardController {

    private final SeoulCardService seoulCardService;
    private final ShareRequestRateLimiter shareRequestRateLimiter;

    @GetMapping("/seoul-cards")
    public List<SeoulCard> findCards(
            @RequestParam(defaultValue = "en") String language, HttpServletRequest request) {
        shareRequestRateLimiter.checkRequestAllowed(request);
        return seoulCardService.findCards(language);
    }
}
