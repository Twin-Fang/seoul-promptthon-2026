package kr.twinfang.seoulit.analysis;

import java.util.regex.Pattern;

/**
 * 같은 가게의 표기 차이 판정: 괄호 설명 제거 후 같음, 지점명 없는 이름 <-> 지점명 붙은 이름
 * 지점명이 둘 다 있으면 같아야만 같은 곳 (성수점 <-> 강남점은 다른 곳), 애매하면 다른 곳
 */
public final class SameStoreNameMatcher {

    /**
     * NONE 다름, SAME_NAME 괄호 설명을 빼면 같은 이름, GENERIC_AND_BRANCH 한쪽만 지점명이 붙음 (지점이 여러 곳일 수 있어 호출부가 모호성을 확인)
     */
    public enum Match {
        NONE, SAME_NAME, GENERIC_AND_BRANCH
    }

    // 괄호·대괄호 설명: (CHAAKAN), [유네스코 세계유산]
    private static final Pattern BRACKET_PATTERN = Pattern.compile("[(（\\[【][^)）\\]】]*[)）\\]】]");
    // 띄어 쓴 마지막 지점 표기: 명동중앙店, 성수점
    private static final Pattern BRANCH_SUFFIX_PATTERN = Pattern.compile("\\s+\\S{1,10}(점|店)$");
    // 이보다 짧은 이름은 우연히 같을 수 있어 비교하지 않음
    private static final int MINIMUM_NAME_LENGTH = 3;

    private SameStoreNameMatcher() {
    }

    public static Match match(String firstName, String secondName) {
        String first = removeBrackets(firstName);
        String second = removeBrackets(secondName);
        String firstNormalized = PlaceKeyBuilder.normalizeName(first);
        String secondNormalized = PlaceKeyBuilder.normalizeName(second);
        if (firstNormalized.length() < MINIMUM_NAME_LENGTH || secondNormalized.length() < MINIMUM_NAME_LENGTH) {
            return Match.NONE;
        }
        if (firstNormalized.equals(secondNormalized)) {
            return Match.SAME_NAME;
        }
        String firstBase = stripBranchSuffix(first);
        String secondBase = stripBranchSuffix(second);
        boolean isFirstBranchOnly = firstBase != null && secondBase == null;
        boolean isSecondBranchOnly = secondBase != null && firstBase == null;
        if (isFirstBranchOnly && PlaceKeyBuilder.normalizeName(firstBase).equals(secondNormalized)) {
            return Match.GENERIC_AND_BRANCH;
        }
        if (isSecondBranchOnly && PlaceKeyBuilder.normalizeName(secondBase).equals(firstNormalized)) {
            return Match.GENERIC_AND_BRANCH;
        }
        return Match.NONE;
    }

    private static String removeBrackets(String name) {
        return name == null ? "" : BRACKET_PATTERN.matcher(name.toLowerCase().strip()).replaceAll(" ").strip();
    }

    // 지점명을 뗀 이름 (지점명이 없으면 null)
    private static String stripBranchSuffix(String name) {
        var matcher = BRANCH_SUFFIX_PATTERN.matcher(name);
        return matcher.find() ? name.substring(0, matcher.start()) : null;
    }
}
