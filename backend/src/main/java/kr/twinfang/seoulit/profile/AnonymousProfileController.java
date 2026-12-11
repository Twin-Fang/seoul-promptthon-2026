package kr.twinfang.seoulit.profile;

import kr.twinfang.seoulit.common.ClientKeyResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * 익명 프로필 API: 저장(동의한 여행자), 집계 조회(관리자 인증 필요)
 */
@RestController
@RequiredArgsConstructor
public class AnonymousProfileController {

    private final AnonymousProfileService anonymousProfileService;
    private final AnonymousProfileRateLimiter anonymousProfileRateLimiter;
    private final AnonymousProfileRepository anonymousProfileRepository;

    @PostMapping("/api/profiles")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveProfile(@RequestBody AnonymousProfileRequest profileRequest, HttpServletRequest request) {
        anonymousProfileRateLimiter.checkRequestAllowed(request);
        anonymousProfileService.save(profileRequest, ClientKeyResolver.toClientKey(request));
    }

    @GetMapping("/api/admin/profile-statistics")
    public ProfileStatisticsResponse findStatistics() {
        return ProfileStatisticsCalculator.calculate(anonymousProfileRepository.findAll());
    }
}
