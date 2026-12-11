package kr.twinfang.seoulit.visitseoul;

/**
 * 원본 사진 주소 > https 주소 (https 화면에서 http 사진은 차단됨)
 */
public final class SecureImageUrl {

    private static final String SECURE_URL_PREFIX = "https://";
    private static final String INSECURE_URL_PREFIX = "http://";

    private SecureImageUrl() {
    }

    /**
     * http는 https로, https는 그대로, 그 밖의 형식(빈 값, null 포함)은 null
     */
    public static String toSecureOrNull(String imageUrl) {
        if (imageUrl == null) {
            return null;
        }
        if (imageUrl.startsWith(INSECURE_URL_PREFIX)) {
            return SECURE_URL_PREFIX + imageUrl.substring(INSECURE_URL_PREFIX.length());
        }
        return imageUrl.startsWith(SECURE_URL_PREFIX) ? imageUrl : null;
    }
}
