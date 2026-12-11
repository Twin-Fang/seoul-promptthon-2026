package kr.twinfang.seoulit.extraction;

import java.util.regex.Pattern;

/**
 * 애매한 장소 후보 판정: 확신도 LOW, 동네 이름만 있는 것 > 결과에서 제외 (놓침보다 오탐이 나쁨, #141)
 */
public final class AmbiguousPlaceRule {

    private static final Pattern NAME_SEPARATOR = Pattern.compile("[\\s\\-]");
    // 동네 이름 비교 때 떼는 행정 접미사
    private static final Pattern AREA_SUFFIX = Pattern.compile("(dong|gu|동|구|洞)$");

    private AmbiguousPlaceRule() {
    }

    // 확신도가 없으면 LOW로 취급
    public static boolean isLowConfidence(ExtractedPlace place) {
        return place.confidence() == null || place.confidence() == ExtractionConfidence.LOW;
    }

    /**
     * 장소 이름이 동네 힌트와 같음 (익선동 = 익선). 뒤에 다른 말이 붙으면 장소 (북촌한옥마을)
     */
    public static boolean isAreaNameOnly(ExtractedPlace place) {
        // 한글 이름이 있으면 한글끼리만 비교
        if (hasText(place.nameKo()) && hasText(place.areaHintKo())) {
            return isSameArea(place.nameKo(), place.areaHintKo());
        }
        return isSameArea(place.nameEn(), place.areaHint()) || isSameArea(place.nameOriginal(), place.areaHint());
    }

    private static boolean isSameArea(String name, String areaHint) {
        return hasText(name) && hasText(areaHint) && toAreaStem(name).equals(toAreaStem(areaHint));
    }

    private static String toAreaStem(String name) {
        String compactName = NAME_SEPARATOR.matcher(name.toLowerCase()).replaceAll("");
        return AREA_SUFFIX.matcher(compactName).replaceFirst("");
    }

    private static boolean hasText(String text) {
        return text != null && !text.isBlank();
    }
}
