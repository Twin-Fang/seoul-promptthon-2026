package kr.twinfang.seoulit.timeline;

import java.text.Normalizer;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.extraction.ExtractedPlace;

/**
 * 한 영상 안에서 같은 곳을 다르게 읽은 이름 판정
 * 비교 전 일반어·지점명·동네 제거, 한글 4자 이상은 자모 1개 차이까지 같은 이름 (블란서 <-> 불란서)
 * 로마자 표기와 "로마자 + 한글" 병기 표기는 한글 이름까지 같으면 같은 곳
 */
final class SimilarPlaceNames {

    // 앞뒤에 붙는 업종 일반어
    private static final Pattern GENERIC_WORD_PATTERN =
            Pattern.compile("^(cafe|café|coffee|카페|カフェ)\\s+|\\s+(cafe|café|coffee|카페|カフェ)$");
    // 띄어 쓴 마지막 지점 표기: 성수점, 弘大店
    private static final Pattern BRANCH_SUFFIX_PATTERN = Pattern.compile("\\s+\\S{1,10}(점|店)$");
    private static final int MINIMUM_FUZZY_HANGUL_LENGTH = 4;
    private static final int MINIMUM_FUZZY_LATIN_LENGTH = 8;

    private SimilarPlaceNames() {
    }

    /**
     * 원문 표기가 같으면 같은 곳. 번역 이름(한글·영어)만 겹치면 원문의 문자 종류가 다르거나 한 글자 차이일 때만
     * (판독이 "가회동 한옥길"의 번역 이름을 "북촌한옥마을"로 적는 경우를 분리)
     */
    static boolean isSamePlace(ExtractedPlace first, ExtractedPlace second) {
        String firstOriginal = simplify(first.nameOriginal(), first.areaHintKo(), first.areaHint());
        String secondOriginal = simplify(second.nameOriginal(), second.areaHintKo(), second.areaHint());
        if (isSameName(firstOriginal, secondOriginal)
                || isBilingualFormOf(firstOriginal, secondOriginal, second)
                || isBilingualFormOf(secondOriginal, firstOriginal, first)) {
            return true;
        }
        Set<String> secondNames = buildComparisonNames(second);
        boolean hasCommonName = buildComparisonNames(first).stream()
                .anyMatch(firstName -> secondNames.stream().anyMatch(secondName -> isSameName(firstName, secondName)));
        return hasCommonName
                && (findScript(firstOriginal) != findScript(secondOriginal)
                        || isOneLetterReplaced(firstOriginal, secondOriginal));
    }

    // 병기 간판: CHANGDEOGGUNG 창덕궁 <-> CHANGDEOGGUNG (한글 부분 = 상대의 한글 이름, 로마자는 한 글자 오탈자 허용)
    private static boolean isBilingualFormOf(String bilingualOriginal, String latinOriginal, ExtractedPlace latinPlace) {
        String koreanName = simplify(latinPlace.nameKo(), latinPlace.areaHintKo(), latinPlace.areaHint());
        if (!isHangul(koreanName) || koreanName.isEmpty() || !isLatin(latinOriginal)
                || !bilingualOriginal.contains(koreanName)) {
            return false;
        }
        String latinPart = bilingualOriginal.replace(koreanName, "");
        return latinPart.equals(latinOriginal) || isOneLetterReplaced(latinPart, latinOriginal);
    }

    // 원문, 한글, 영어 이름을 정리한 값 (빈 값 제외)
    private static Set<String> buildComparisonNames(ExtractedPlace place) {
        Set<String> names = new HashSet<>();
        for (String name : new String[] {place.nameOriginal(), place.nameKo(), place.nameEn()}) {
            String simplified = simplify(name, place.areaHintKo(), place.areaHint());
            if (!simplified.isEmpty()) {
                names.add(simplified);
            }
        }
        return names;
    }

    private static boolean isSameName(String first, String second) {
        return !first.isEmpty() && (first.equals(second) || isOneHangulLetterApart(first, second));
    }

    // 글자 하나만 바뀐 오독: hanuk <-> hanok
    private static boolean isOneLetterReplaced(String first, String second) {
        return first.length() == second.length() && first.length() >= MINIMUM_FUZZY_LATIN_LENGTH
                && countDifferentLetters(first, second) == 1;
    }

    private static int countDifferentLetters(String first, String second) {
        int differentLetterCount = 0;
        for (int index = 0; index < first.length(); index++) {
            if (first.charAt(index) != second.charAt(index)) {
                differentLetterCount++;
            }
        }
        return differentLetterCount;
    }

    // 이름의 첫 글자 문자 종류 (가나·한자는 일본어 하나로 취급)
    private static Character.UnicodeScript findScript(String name) {
        if (name.isEmpty()) {
            return Character.UnicodeScript.UNKNOWN;
        }
        Character.UnicodeScript script = Character.UnicodeScript.of(name.codePointAt(0));
        return script == Character.UnicodeScript.KATAKANA || script == Character.UnicodeScript.HIRAGANA
                ? Character.UnicodeScript.HAN
                : script;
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
        return countDifferentLetters(firstLetters, secondLetters) == 1;
    }

    private static boolean isLatin(String text) {
        return !text.isEmpty() && text.codePoints()
                .allMatch(letter -> Character.isDigit(letter)
                        || Character.UnicodeScript.of(letter) == Character.UnicodeScript.LATIN);
    }

    private static boolean isHangul(String text) {
        return text.chars().allMatch(letter -> letter >= '가' && letter <= '힣');
    }
}
