package kr.twinfang.seoulit.admin;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import kr.twinfang.seoulit.admin.AdminSessionTokenService.IssuedSession;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 관리자 로그인 API: 상태 확인, 로그인 (인증 없이 열린 경로는 이 2개뿐)
 * 로그인: 횟수 제한 > 설정 확인 > 아이디·비밀번호 비교 > 세션 발급
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private static final String HASH_ALGORITHM = "SHA-256";

    private final AdminProperties adminProperties;
    private final AdminSessionTokenService adminSessionTokenService;
    private final AdminLoginRateLimiter adminLoginRateLimiter;

    // 배포 워크플로 상태 확인용 (200 고정)
    @GetMapping("/auth-status")
    public AuthStatusResponse findAuthStatus() {
        return new AuthStatusResponse(true);
    }

    @PostMapping("/login")
    public IssuedSession login(@RequestBody LoginRequest loginRequest, HttpServletRequest request) {
        adminLoginRateLimiter.checkRequestAllowed(request);
        if (!adminProperties.isConfigured()) {
            throw new SeoulitException(ErrorCode.ADMIN_NOT_CONFIGURED);
        }
        // 두 값 모두 비교 (&: 아이디가 틀려도 비밀번호 비교를 건너뛰지 않음)
        boolean isMatched = isSameText(adminProperties.username(), loginRequest.username())
                & isSameText(adminProperties.password(), loginRequest.password());
        if (!isMatched) {
            throw new SeoulitException(ErrorCode.UNAUTHORIZED, "The username or password is incorrect.");
        }
        return adminSessionTokenService.issueSession();
    }

    // 해시끼리 상수 시간 비교 (길이 차이도 드러나지 않음)
    private boolean isSameText(String expectedText, String givenText) {
        return MessageDigest.isEqual(hash(expectedText), hash(givenText == null ? "" : givenText));
    }

    private byte[] hash(String text) {
        try {
            return MessageDigest.getInstance(HASH_ALGORITHM).digest(text.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    public record AuthStatusResponse(boolean isPasswordRequired) {
    }

    public record LoginRequest(String username, String password) {
    }
}
