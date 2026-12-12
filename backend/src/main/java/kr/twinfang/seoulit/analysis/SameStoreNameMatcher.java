package kr.twinfang.seoulit.analysis;

import java.util.regex.Pattern;
import kr.twinfang.seoulit.extraction.PlaceCategory;

/**
 * 같은 가게의 표기 차이 판정: 괄호 설명 제거 후 같음, 지점명 없는 이름 <-> 지점명 붙은 이름
 * 지점명이 둘 다 있으면 같아야만 같은 곳 (성수점 <-> 강남점은 다른 곳), 애매하면 다른 곳
 */
public final class SameStoreNameMatcher {

    /**
     * NONE 다름, SAME_NAME 괄호 설명을 빼면 같은 이름, GENERIC_AND_BRANCH 한쪽만 지점명이 붙음 (지점이 여러 곳일 수 있어 호출부가 모호성을 확인)
     * SAME_CHAIN 한쪽 이름이 다른 쪽 이름의 앞 단어들과 같음 (올리브영 <-> 올리브영 명동 센트럴, 호출부가 공식 장소·분류로 체인인지 확인)
     * SIMILAR_SPELLING 한 글자만 다른 긴 이름 (포스톤주 <-> 포스톤즈, 호출부가 둘 다 공식 장소 없음을 확인, 가장 약한 판정)
     */
    public enum Match {
        NONE, SAME_NAME, GENERIC_AND_BRANCH, SAME_CHAIN, SIMILAR_SPELLING
    }

    // 괄호·대괄호 설명: (CHAAKAN), [유네스코 세계유산]
    private static final Pattern BRACKET_PATTERN = Pattern.compile("[(（\\[【][^)）\\]】]*[)）\\]】]");
    // 띄어 쓴 마지막 지점 표기: 명동중앙店, 성수점
    private static final Pattern BRANCH_SUFFIX_PATTERN = Pattern.compile("\\s+\\S{1,10}(점|店)$");
    // 이보다 짧은 이름은 우연히 같을 수 있어 비교하지 않음
    private static final int MINIMUM_NAME_LENGTH = 3;
    // 단어 구분: 공백, 가운뎃점 (Olive Young・ミョンドン店)
    private static final String WORD_DELIMITER_REGEX = "[\\s・·]+";
    // 체인 이름(브랜드)으로 볼 최소 길이: 한 글자 차이 우연 일치 방지 (올리브영 = 4)
    private static final int MINIMUM_CHAIN_NAME_LENGTH = 4;
    // 한 글자 차이를 같은 가게로 볼 최소 이름 길이: 짧으면 다른 가게일 가능성이 큼 (포스톤주 = 4)
    private static final int MINIMUM_SIMILAR_SPELLING_NAME_LENGTH = 4;

    private SameStoreNameMatcher() {
    }

    /**
     * 체인점이 될 수 있는 분류인가 (음식점, 쇼핑만: 궁궐·전망대 같은 명소는 이름이 앞부분만 같아도 다른 장소)
     */
    public static boolean isChainStoreCategory(String categoryGroup) {
        return PlaceCategory.RESTAURANT.toCategoryGroup().equals(categoryGroup)
                || PlaceCategory.SHOPPING.toCategoryGroup().equals(categoryGroup);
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
        if (isBrandPrefix(first, second) || isBrandPrefix(second, first)) {
            return Match.SAME_CHAIN;
        }
        // 지점명이 붙은 이름끼리는 한 글자 차이가 곧 다른 지점 (성수점 <-> 성동점)
        boolean isSimilarSpelling = firstBase == null && secondBase == null
                && isOneCharacterDifferent(firstNormalized, secondNormalized);
        return isSimilarSpelling ? Match.SIMILAR_SPELLING : Match.NONE;
    }

    // 길이가 같고 정확히 한 글자만 다름 (숫자 차이는 다른 가게: 1호 <-> 2호)
    private static boolean isOneCharacterDifferent(String firstNormalized, String secondNormalized) {
        if (firstNormalized.length() != secondNormalized.length()
                || firstNormalized.length() < MINIMUM_SIMILAR_SPELLING_NAME_LENGTH) {
            return false;
        }
        int differentCount = 0;
        for (int index = 0; index < firstNormalized.length(); index++) {
            char firstCharacter = firstNormalized.charAt(index);
            char secondCharacter = secondNormalized.charAt(index);
            if (firstCharacter == secondCharacter) {
                continue;
            }
            if (Character.isDigit(firstCharacter) || Character.isDigit(secondCharacter)) {
                return false;
            }
            differentCount++;
        }
        return differentCount == 1;
    }

    // 짧은 이름의 단어들이 긴 이름의 앞 단어들과 같음 (더 긴 쪽이 단어가 더 많음)
    private static boolean isBrandPrefix(String brandName, String longerName) {
        String[] brandWords = brandName.split(WORD_DELIMITER_REGEX);
        String[] longerWords = longerName.split(WORD_DELIMITER_REGEX);
        if (PlaceKeyBuilder.normalizeName(brandName).length() < MINIMUM_CHAIN_NAME_LENGTH
                || brandWords.length >= longerWords.length) {
            return false;
        }
        for (int index = 0; index < brandWords.length; index++) {
            if (!brandWords[index].equals(longerWords[index])) {
                return false;
            }
        }
        return true;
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
