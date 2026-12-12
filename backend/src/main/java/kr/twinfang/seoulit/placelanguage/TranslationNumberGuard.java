package kr.twinfang.seoulit.placelanguage;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 번역 검사: 숫자 종류(전화·번지·시각 포함)와 URL이 원문과 같은지 (다르면 번역을 버리고 원문 사용)
 */
public final class TranslationNumberGuard {

    private static final Pattern DIGIT_RUN_PATTERN = Pattern.compile("\\d+");
    // 서수 접두 "제N" (제2캠퍼스, 제3주차장)
    private static final Pattern ORDINAL_PREFIX_PATTERN = Pattern.compile("제\\d+");
    private static final Pattern URL_PATTERN = Pattern.compile("(?:https?://|www\\.)[^\\s)\\]」』]+");
    // URL 끝에 붙은 문장부호
    private static final Pattern TRAILING_PUNCTUATION_PATTERN = Pattern.compile("[.,;:!?。、]+$");

    private TranslationNumberGuard() {
    }

    /**
     * 원문 <-> 번역문의 숫자 묶음과 URL 목록이 같은지 (순서 무관)
     */
    public static boolean hasSameNumbersAndUrls(String sourceText, String translatedText) {
        // 같은 숫자가 반복되는 "1월 1일"은 "1 de enero"처럼 한 번만 쓸 수 있어 숫자 종류로 비교
        Set<String> translatedNumbers = new TreeSet<>(collect(DIGIT_RUN_PATTERN, translatedText));
        // 서수 접두 "제2캠퍼스"는 번역에서 "두 번째"처럼 낱말이 될 수 있어 빼고 센 숫자도 허용
        boolean isNumberMatched = new TreeSet<>(collect(DIGIT_RUN_PATTERN, sourceText)).equals(translatedNumbers)
                || new TreeSet<>(collect(DIGIT_RUN_PATTERN, ORDINAL_PREFIX_PATTERN.matcher(sourceText).replaceAll("")))
                        .equals(translatedNumbers);
        return isNumberMatched && collect(URL_PATTERN, sourceText).equals(collect(URL_PATTERN, translatedText));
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
