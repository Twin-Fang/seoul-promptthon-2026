package kr.twinfang.seoulit.analysis;

import java.security.SecureRandom;
import java.util.Base64;

/**
 * 공유용 ID 생성: 추측할 수 없는 URL 안전 문자열 16자 (난수 12바이트 > base64url)
 * 순번 ID(analysisId)는 공유 주소에 쓰지 않음
 */
public final class ShareIdGenerator {

    public static final int SHARE_ID_LENGTH = 16;
    private static final int RANDOM_BYTE_COUNT = 12;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private ShareIdGenerator() {
    }

    public static String generateShareId() {
        byte[] randomBytes = new byte[RANDOM_BYTE_COUNT];
        SECURE_RANDOM.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }

    /**
     * 공유 ID 형식 확인: URL 안전 문자(영문·숫자·-·_) 16자
     */
    public static boolean isValidShareId(String shareId) {
        return shareId != null && shareId.matches("[A-Za-z0-9_-]{" + SHARE_ID_LENGTH + "}");
    }
}
