package kr.twinfang.seoulit.placelanguage;

import java.util.regex.Pattern;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;

/**
 * 글이 화면 언어인지 판별: 한글 포함 여부, 번역이 필요한 글인지
 */
public final class ScreenLanguageText {

    private static final Pattern HANGUL_PATTERN = Pattern.compile("[\\u1100-\\u11FF\\u3131-\\u318E\\uAC00-\\uD7A3]");
    private static final Pattern LETTER_PATTERN = Pattern.compile("\\p{L}");

    private ScreenLanguageText() {
    }

    public static boolean containsHangul(String text) {
        return text != null && HANGUL_PATTERN.matcher(text).find();
    }

    /**
     * 글 > 화면 언어로 번역해야 하는지
     * 화면이 ko가 아니면: 한글이 남았거나, 데이터가 다른 외국어(ko 제외)로 왔을 때
     * 화면이 ko면: 한글이 없고 글자가 있는데 데이터가 ko가 아닐 때 (dataLanguage가 null이면 판단 불가 > 번역 안 함)
     */
    public static boolean needsTranslation(String text, String screenLanguage, String dataLanguage) {
        if (text == null || text.isBlank() || !LETTER_PATTERN.matcher(text).find()) {
            return false;
        }
        boolean isKoreanScreen = VisitSeoulLanguages.KOREAN.equals(screenLanguage);
        boolean isKnownOtherDataLanguage = dataLanguage != null && !dataLanguage.isBlank()
                && !dataLanguage.equals(screenLanguage) && !VisitSeoulLanguages.KOREAN.equals(dataLanguage);
        if (isKoreanScreen) {
            return !containsHangul(text) && isKnownOtherDataLanguage;
        }
        return containsHangul(text) || isKnownOtherDataLanguage;
    }
}
