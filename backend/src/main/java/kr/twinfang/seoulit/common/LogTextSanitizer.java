package kr.twinfang.seoulit.common;

/**
 * 로그용 값 정리 (제어문자 > ?, 120자 제한)
 */
public final class LogTextSanitizer {

    private static final int MAXIMUM_LOG_TEXT_LENGTH = 120;
    private static final String EMPTY_PLACEHOLDER = "-";

    private LogTextSanitizer() {
    }

    public static String sanitize(String externalText) {
        if (externalText == null || externalText.isBlank()) {
            return EMPTY_PLACEHOLDER;
        }
        String withoutControlCharacters = externalText.replaceAll("\\p{Cntrl}", "?");
        if (withoutControlCharacters.length() <= MAXIMUM_LOG_TEXT_LENGTH) {
            return withoutControlCharacters;
        }
        return withoutControlCharacters.substring(0, MAXIMUM_LOG_TEXT_LENGTH) + "...";
    }
}
