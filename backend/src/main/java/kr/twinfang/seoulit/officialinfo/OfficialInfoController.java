package kr.twinfang.seoulit.officialinfo;

import jakarta.servlet.http.HttpServletRequest;
import kr.twinfang.seoulit.common.OfficialInfoRateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 서울관광재단 공식 정보 API (조회 전용, IP 해시당 분당 120회 제한)
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class OfficialInfoController {

    private final OfficialInfoService officialInfoService;
    private final OfficialInfoRateLimiter officialInfoRateLimiter;

    @GetMapping("/places/official-info")
    public OfficialInfoResponse findOfficialInfo(
            @RequestParam String contentId, @RequestParam(defaultValue = "en") String language,
            HttpServletRequest request) {
        officialInfoRateLimiter.checkRequestAllowed(request);
        return officialInfoService.findOfficialInfo(contentId, language);
    }
}
