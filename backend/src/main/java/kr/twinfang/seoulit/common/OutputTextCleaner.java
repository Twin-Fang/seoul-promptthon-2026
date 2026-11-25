package kr.twinfang.seoulit.common;

import java.util.regex.Pattern;

/**
 * 모델 출력 문자열 정리 (HTML 태그·URL·꺾쇠·백틱 제거 > 공백 정리 > 길이 제한)
 * 길이 제한 2종: 그대로 자르기(clean), 단어 경계에서 자르고 말줄임표(cleanAtWordBoundary)
 */
public final class OutputTextCleaner {

    private static final Pattern HTML_TAG_PATTERN = Pattern.compile("<[^>]*>");
    private static final Pattern URL_PATTERN = Pattern.compile("(?i)\\b(?:https?://|www\\.)\\S+");
    // 태그가 닫히지 않은 채 남은 꺾쇠, 코드 표시용 백틱
    private static final Pattern MARKUP_CHARACTER_PATTERN = Pattern.compile("[<>`]");
    private static final Pattern WHITESPACE_PATTERN = Pattern.compile("\\s+");
    private static final String ELLIPSIS = "…";
    // 단어 경계가 이 비율보다 앞이면(공백 없는 일본어·중국어 등) 글자 수로 자름
    private static final double MINIMUM_WORD_BOUNDARY_RATIO = 0.5;

    private OutputTextCleaner() {
    }

    /**
     * 정리된 문자열 (null이면 빈 문자열, 길이는 코드포인트 기준)
     */
    public static String clean(String rawText, int maximumLength) {
        String compactText = removeMarkup(rawText);
        if (countCodePoints(compactText) <= maximumLength) {
            return compactText;
        }
        return cutByCodePoints(compactText, maximumLength).strip();
    }

    /**
     * 정리된 문자열, 길면 단어 경계에서 자르고 말줄임표 추가 (말줄임표 포함 maximumLength 이내)
     */
    public static String cleanAtWordBoundary(String rawText, int maximumLength) {
        String compactText = removeMarkup(rawText);
        if (countCodePoints(compactText) <= maximumLength) {
            return compactText;
        }
        String cutText = cutByCodePoints(compactText, maximumLength - 1);
        // 잘린 지점이 단어 중간이면 마지막 공백까지 되돌림
        boolean isCutInsideWord = !Character.isWhitespace(compactText.codePointAt(cutText.length()));
        int lastSpaceIndex = cutText.lastIndexOf(' ');
        if (isCutInsideWord && lastSpaceIndex >= cutText.length() * MINIMUM_WORD_BOUNDARY_RATIO) {
            cutText = cutText.substring(0, lastSpaceIndex);
        }
        return cutText.strip() + ELLIPSIS;
    }

    private static String removeMarkup(String rawText) {
        if (rawText == null) {
            return "";
        }
        String withoutHtmlTags = HTML_TAG_PATTERN.matcher(rawText).replaceAll(" ");
        String withoutUrls = URL_PATTERN.matcher(withoutHtmlTags).replaceAll(" ");
        String withoutMarkup = MARKUP_CHARACTER_PATTERN.matcher(withoutUrls).replaceAll(" ");
        return WHITESPACE_PATTERN.matcher(withoutMarkup).replaceAll(" ").strip();
    }

    private static int countCodePoints(String text) {
        return text.codePointCount(0, text.length());
    }

    private static String cutByCodePoints(String text, int codePointCount) {
        return text.substring(0, text.offsetByCodePoints(0, codePointCount));
    }
}
