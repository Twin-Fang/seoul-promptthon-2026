package kr.twinfang.seoulit.timeline;

import java.text.Normalizer;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.extraction.ExtractedPlace;

/**
 * 한 영상 안에서 같은 곳을 다르게 읽은 이름 판정
 * 같은 곳 2가지: 일반어·지점명을 뺀 이름 일치, 한글 4자 이상에서 자모 1개 차이 (블란서 <-> 불란서)
 */
final class SimilarPlaceNames {

    // 앞뒤에 붙는 업종 일반어
    private static final Pattern GENERIC_WORD_PATTERN =
            Pattern.compile("^(cafe|café|coffee|카페|カフェ)\\s+|\\s+(cafe|café|coffee|카페|カフェ)$");
    // 띄어 쓴 마지막 지점 표기: 성수점, 弘大店
    private static final Pattern BRANCH_SUFFIX_PATTERN = Pattern.compile("\\s+\\S{1,10}(점|店)$");
    private static final int MINIMUM_FUZZY_HANGUL_LENGTH = 4;

    private SimilarPlaceNames() {
    }

    /**
     * 비교용 이름 묶음: 원문, 한글, 영어 이름을 정리한 값 (빈 값 제외)
     */
    static Set<String> buildComparisonNames(ExtractedPlace place) {
        Set<String> names = new HashSet<>();
        for (String name : new String[] {place.nameOriginal(), place.nameKo(), place.nameEn()}) {
            String simplified = simplify(name, place.areaHintKo(), place.areaHint());
            if (!simplified.isEmpty()) {
                names.add(simplified);
            }
        }
        return names;
    }

    static boolean isSamePlace(Set<String> first, Set<String> second) {
        return first.stream().anyMatch(firstName ->
                second.stream().anyMatch(secondName ->
                        firstName.equals(secondName) || isOneHangulLetterApart(firstName, secondName)));
    }

    private static String simplify(String name, String... areaHints) {
        if (name == null) {
            return "";
        }
        String lowerCaseName = name.strip().toLowerCase();
        String withoutBranch = BRANCH_SUFFIX_PATTERN.matcher(lowerCaseName).replaceFirst("");
        String withoutGenericWord = GENERIC_WORD_PATTERN.matcher(withoutBranch).replaceAll("");
        for (String areaHint : areaHints) {
            // 이름 뒤에 붙은 동네: "누데이크 성수"
            if (areaHint != null && !areaHint.isBlank()) {
                String areaSuffix = " " + areaHint.strip().toLowerCase();
                if (withoutGenericWord.endsWith(areaSuffix)) {
                    withoutGenericWord = withoutGenericWord.substring(0, withoutGenericWord.length() - areaSuffix.length());
                }
            }
        }
        return PlaceKeyBuilder.normalizeName(withoutGenericWord);
    }

    private static boolean isOneHangulLetterApart(String first, String second) {
        if (first.length() != second.length() || first.length() < MINIMUM_FUZZY_HANGUL_LENGTH
                || !isHangul(first) || !isHangul(second)) {
            return false;
        }
        String firstLetters = Normalizer.normalize(first, Normalizer.Form.NFD);
        String secondLetters = Normalizer.normalize(second, Normalizer.Form.NFD);
        if (firstLetters.length() != secondLetters.length()) {
            return false;
        }
        int differentLetterCount = 0;
        for (int index = 0; index < firstLetters.length(); index++) {
            if (firstLetters.charAt(index) != secondLetters.charAt(index)) {
                differentLetterCount++;
            }
        }
        return differentLetterCount == 1;
    }

    private static boolean isHangul(String text) {
        return text.chars().allMatch(letter -> letter >= '가' && letter <= '힣');
    }
}
