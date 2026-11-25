package kr.twinfang.seoulit.dashboard;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 대시보드 인증: 비밀번호 확인, 토큰 발급(메모리 보관 12시간), 토큰 검증
 * ADMIN_PASSWORD가 없으면 인증 없이 통과
 */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private static final Duration TOKEN_VALID_DURATION = Duration.ofHours(12);
    private static final int TOKEN_BYTE_LENGTH = 32;
    private static final String MESSAGE_WRONG_PASSWORD = "The password is incorrect.";

    private final SeoulitProperties seoulitProperties;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, Instant> expiresAtByToken = new ConcurrentHashMap<>();

    public boolean isPasswordRequired() {
        return seoulitProperties.admin().isPasswordRequired();
    }

    /**
     * 로그인: 비밀번호 비교(걸리는 시간이 일정한 비교) > 토큰 발급
     */
    public String login(String password) {
        if (isPasswordRequired() && !isPasswordMatched(password)) {
            throw new SeoulitException(ErrorCode.UNAUTHORIZED, MESSAGE_WRONG_PASSWORD);
        }
        removeExpiredTokens();
        byte[] tokenBytes = new byte[TOKEN_BYTE_LENGTH];
        secureRandom.nextBytes(tokenBytes);
        String token = HexFormat.of().formatHex(tokenBytes);
        expiresAtByToken.put(token, Instant.now().plus(TOKEN_VALID_DURATION));
        return token;
    }

    /**
     * 요청 토큰 검증 (비밀번호 미설정이면 항상 통과, 실패 시 UNAUTHORIZED)
     */
    public void requireAuthorized(String token) {
        if (!isPasswordRequired()) {
            return;
        }
        Instant expiresAt = token == null ? null : expiresAtByToken.get(token);
        if (expiresAt == null || expiresAt.isBefore(Instant.now())) {
            throw new SeoulitException(ErrorCode.UNAUTHORIZED);
        }
    }

    private boolean isPasswordMatched(String password) {
        if (password == null) {
            return false;
        }
        return MessageDigest.isEqual(
                password.getBytes(StandardCharsets.UTF_8),
                seoulitProperties.admin().password().getBytes(StandardCharsets.UTF_8));
    }

    private void removeExpiredTokens() {
        Instant now = Instant.now();
        expiresAtByToken.values().removeIf(expiresAt -> expiresAt.isBefore(now));
    }
}
