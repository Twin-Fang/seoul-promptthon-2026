package kr.twinfang.seoulit.common;

/**
 * 원본 사진 주소 > https 주소 (https 화면에서 http 사진은 차단됨, 그 외 형식은 null)
 */
public final class SecureImageUrl {

    private static final String SECURE_URL_PREFIX = "https://";
    private static final String INSECURE_URL_PREFIX = "http://";

    private SecureImageUrl() {
    }

    public static String from(String imageUrl) {
        if (imageUrl == null) {
            return null;
        }
        if (imageUrl.startsWith(INSECURE_URL_PREFIX)) {
            return SECURE_URL_PREFIX + imageUrl.substring(INSECURE_URL_PREFIX.length());
        }
        return imageUrl.startsWith(SECURE_URL_PREFIX) ? imageUrl : null;
    }
}
