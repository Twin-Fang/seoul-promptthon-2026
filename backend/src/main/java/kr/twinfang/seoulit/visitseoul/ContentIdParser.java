package kr.twinfang.seoulit.visitseoul;

/**
 * 콘텐츠 ID 해석: 언어판 접두사 3자를 뺀 공통 ID (ENP031927 > 031927)
 */
public final class ContentIdParser {

    private static final int CONTENT_ID_LANGUAGE_PREFIX_LENGTH = 3;

    private ContentIdParser() {
    }

    public static String toBaseId(String contentId) {
        return contentId.length() > CONTENT_ID_LANGUAGE_PREFIX_LENGTH
                ? contentId.substring(CONTENT_ID_LANGUAGE_PREFIX_LENGTH)
                : contentId;
    }
}
