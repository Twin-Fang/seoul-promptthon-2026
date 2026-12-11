package kr.twinfang.seoulit.liveinfo;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.common.OutputTextCleaner;

/**
 * 지금 상황 안내 출력 정리: 마크업·이모지 제거 > 길이 제한 > 입력에 없는 숫자가 든 문장은 버림
 * 버린 카드는 null (화면이 서울시 원문을 그대로 보여 줌)
 */
final class NowGuideOutputCleaner {

    // 카드 안내 최대 길이 (글자 수)
    private static final int MAXIMUM_GUIDE_LENGTH = 220;
    private static final Pattern NUMBER_PATTERN = Pattern.compile("\\d+(?:\\.\\d+)?");
    private static final Pattern THOUSANDS_SEPARATOR_PATTERN = Pattern.compile("(?<=\\d),(?=\\d{3})");
    // 이모지·그림 기호 (기호 분류 + 서로게이트 쌍)
    private static final Pattern EMOJI_PATTERN = Pattern.compile("[\\p{So}\\p{Cs}\\uFE0F\\u200D]");

    private NowGuideOutputCleaner() {
    }

    static NowGuide clean(NowGuide rawGuide, String userMessage) {
        if (rawGuide == null) {
            return NowGuide.empty();
        }
        Set<String> allowedNumbers = new HashSet<>(extractNumbers(userMessage));
        return new NowGuide(
                cleanCard(rawGuide.crowd(), allowedNumbers),
                cleanCard(rawGuide.weather(), allowedNumbers),
                cleanCard(rawGuide.air(), allowedNumbers));
    }

    private static String cleanCard(String rawText, Set<String> allowedNumbers) {
        String withoutEmoji = EMOJI_PATTERN.matcher(rawText == null ? "" : rawText).replaceAll("");
        String cleanText = OutputTextCleaner.clean(withoutEmoji, MAXIMUM_GUIDE_LENGTH);
        if (cleanText.isEmpty() || !allowedNumbers.containsAll(extractNumbers(cleanText))) {
            return null;
        }
        return cleanText;
    }

    // "7,500" > "7500", "3.0" > "3.0"와 "3" 모두 허용 대상
    static List<String> extractNumbers(String text) {
        List<String> numbers = new ArrayList<>();
        Matcher matcher = NUMBER_PATTERN.matcher(THOUSANDS_SEPARATOR_PATTERN.matcher(text).replaceAll(""));
        while (matcher.find()) {
            String number = matcher.group();
            numbers.add(number);
            // 소수점 값은 정수 부분과 끝 0 제거형도 같은 값으로 인정 (3.0 > 3)
            if (number.contains(".")) {
                numbers.add(number.replaceAll("\\.0+$", ""));
            }
        }
        return numbers;
    }
}
