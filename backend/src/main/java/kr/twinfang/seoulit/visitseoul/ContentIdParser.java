package kr.twinfang.seoulit.visitseoul;

/**
 * 콘텐츠 ID > 언어와 무관한 공통 ID
 * 데이터 서버 ID(tour-132183)는 그대로, 예전 재단 ID는 언어 접두사 3자 제거 (ENP031927 > 031927)
 */
public final class ContentIdParser {

    private static final int CONTENT_ID_LANGUAGE_PREFIX_LENGTH = 3;

    private static final String DATA_SERVER_ID_DELIMITER = "-";

    private ContentIdParser() {
    }

    public static String toBaseId(String contentId) {
        if (contentId.contains(DATA_SERVER_ID_DELIMITER)) {
            return contentId;
        }
        return contentId.length() > CONTENT_ID_LANGUAGE_PREFIX_LENGTH
                ? contentId.substring(CONTENT_ID_LANGUAGE_PREFIX_LENGTH)
                : contentId;
    }
}
