package kr.twinfang.seoulit.admin;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * 관리자 세션 토큰: 발급, 서명·만료 확인
 * 모양: {만료 epoch 초}.{HMAC-SHA256} / 서명 키는 기동할 때 새로 만듦 (재시작하면 모두 만료)
 */
@Component
public class AdminSessionTokenService {

    // 로그인 유지 시간
    static final Duration SESSION_DURATION = Duration.ofHours(8);
    private static final String SIGNATURE_ALGORITHM = "HmacSHA256";
    private static final int SIGNING_KEY_BYTES = 32;
    private static final String TOKEN_DELIMITER = ".";

    private final byte[] signingKey = new byte[SIGNING_KEY_BYTES];
    private final Clock clock;

    @Autowired
    public AdminSessionTokenService() {
        this(Clock.systemUTC());
    }

    AdminSessionTokenService(Clock clock) {
        this.clock = clock;
        new SecureRandom().nextBytes(signingKey);
    }

    public IssuedSession issueSession() {
        Instant expiresAt = clock.instant().plus(SESSION_DURATION);
        String payload = Long.toString(expiresAt.getEpochSecond());
        return new IssuedSession(payload + TOKEN_DELIMITER + sign(payload), expiresAt.getEpochSecond());
    }

    /**
     * 토큰 확인: 모양 > 서명 (상수 시간 비교) > 만료
     */
    public boolean isValidToken(String token) {
        if (token == null) {
            return false;
        }
        int delimiterIndex = token.indexOf(TOKEN_DELIMITER);
        if (delimiterIndex < 0) {
            return false;
        }
        String payload = token.substring(0, delimiterIndex);
        String signature = token.substring(delimiterIndex + 1);
        if (!MessageDigest.isEqual(
                sign(payload).getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8))) {
            return false;
        }
        // 서명이 맞으면 서버가 만든 숫자
        return clock.instant().getEpochSecond() < Long.parseLong(payload);
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance(SIGNATURE_ALGORITHM);
            mac.init(new SecretKeySpec(signingKey, SIGNATURE_ALGORITHM));
            return Base64.getUrlEncoder()
                    .withoutPadding()
                    .encodeToString(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("HmacSHA256 is not available", exception);
        }
    }

    // expiresAtEpochSeconds: 만료 시각 (epoch 초)
    public record IssuedSession(String token, long expiresAtEpochSeconds) {
    }
}
