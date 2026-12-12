package kr.twinfang.seoulit.placelanguage;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 번역 검사: 숫자(전화·번지·시각 포함)와 URL이 원문과 같은지 (다르면 번역을 버리고 원문 사용)
 */
public final class TranslationNumberGuard {

    private static final Pattern DIGIT_RUN_PATTERN = Pattern.compile("\\d+");
    private static final Pattern URL_PATTERN = Pattern.compile("(?:https?://|www\\.)[^\\s)\\]」』]+");
    // URL 끝에 붙은 문장부호
    private static final Pattern TRAILING_PUNCTUATION_PATTERN = Pattern.compile("[.,;:!?。、]+$");

    private TranslationNumberGuard() {
    }

    /**
     * 원문 <-> 번역문의 숫자 묶음과 URL 목록이 같은지 (순서 무관)
     */
    public static boolean hasSameNumbersAndUrls(String sourceText, String translatedText) {
        return collect(DIGIT_RUN_PATTERN, sourceText).equals(collect(DIGIT_RUN_PATTERN, translatedText))
                && collect(URL_PATTERN, sourceText).equals(collect(URL_PATTERN, translatedText));
    }

    private static List<String> collect(Pattern pattern, String text) {
        List<String> found = new ArrayList<>();
        Matcher matcher = pattern.matcher(text);
        while (matcher.find()) {
            found.add(TRAILING_PUNCTUATION_PATTERN.matcher(matcher.group()).replaceAll(""));
        }
        Collections.sort(found);
        return found;
    }
}
