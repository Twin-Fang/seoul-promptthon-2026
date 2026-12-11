package kr.twinfang.seoulit.operator;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 브리핑 환각 숫자 검사: 문장 속 숫자 토큰 > digest 숫자 토큰 집합에 있는지
 * 쉼표·% 제거, 줄 앞 순번("1.")은 제외, 큰 수의 만·억 표기(2310000 > 231)는 허용
 */
final class BriefingNumberChecker {

    private static final Pattern NUMBER_PATTERN = Pattern.compile("\\d+(?:\\.\\d+)?");
    private static final Pattern THOUSANDS_SEPARATOR_PATTERN = Pattern.compile("(?<=\\d),(?=\\d{3})");
    private static final Pattern LEADING_ORDINAL_PATTERN = Pattern.compile("(?m)^\\s*\\d+[.)]\\s+");
    // 한글 단위 표기로 줄여 쓸 수 있는 기준 (만 = 10,000, 억 = 100,000,000)
    private static final List<Long> KOREAN_UNIT_DIVISORS = List.of(10_000L, 100_000_000L);

    private BriefingNumberChecker() {
    }

    /**
     * 텍스트 > 숫자 토큰 집합 (digest 쪽: 큰 수의 만·억 환산값도 함께 허용)
     */
    static Set<String> extractNumberTokens(String text) {
        Set<String> numberTokens = new LinkedHashSet<>();
        for (String token : findRawTokens(text)) {
            numberTokens.add(token);
            addKoreanUnitTokens(token, numberTokens);
        }
        return numberTokens;
    }

    /**
     * 문장 > digest 에 없는 숫자 토큰 (없으면 빈 집합)
     */
    static Set<String> findUnknownNumbers(String sentence, Set<String> digestNumbers) {
        Set<String> unknownNumbers = new LinkedHashSet<>(findRawTokens(removeLeadingOrdinals(sentence)));
        unknownNumbers.removeAll(digestNumbers);
        return unknownNumbers;
    }

    private static List<String> findRawTokens(String text) {
        String withoutSeparators = THOUSANDS_SEPARATOR_PATTERN.matcher(text).replaceAll("");
        Matcher matcher = NUMBER_PATTERN.matcher(withoutSeparators);
        return matcher.results().map(match -> normalize(match.group())).toList();
    }

    private static String removeLeadingOrdinals(String sentence) {
        return LEADING_ORDINAL_PATTERN.matcher(sentence).replaceAll("");
    }

    // 14.50 = 14.5, 031 = 31
    private static String normalize(String token) {
        return new BigDecimal(token).stripTrailingZeros().toPlainString();
    }

    private static void addKoreanUnitTokens(String token, Set<String> numberTokens) {
        BigDecimal value = new BigDecimal(token);
        for (long divisor : KOREAN_UNIT_DIVISORS) {
            if (value.compareTo(BigDecimal.valueOf(divisor)) < 0) {
                continue;
            }
            BigDecimal converted = value.divide(BigDecimal.valueOf(divisor));
            numberTokens.add(normalize(converted.setScale(0, RoundingMode.DOWN).toPlainString()));
            numberTokens.add(normalize(converted.setScale(0, RoundingMode.HALF_UP).toPlainString()));
            numberTokens.add(normalize(converted.setScale(1, RoundingMode.HALF_UP).toPlainString()));
        }
    }
}
