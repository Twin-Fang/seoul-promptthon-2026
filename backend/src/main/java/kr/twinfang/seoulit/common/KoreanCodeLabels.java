package kr.twinfang.seoulit.common;

import java.util.Map;

/**
 * 코드 > 한국어 표시 이름 단일 지점: 장소 분류 5종, 언어 코드 (내보내기·요약 입력용)
 * 모르는 코드는 코드 그대로
 */
public final class KoreanCodeLabels {

    // 장소 분류(category_group) > 한국어
    private static final Map<String, String> CATEGORY_NAME_BY_CODE = Map.of(
            "attraction", "명소",
            "restaurant", "음식점",
            "shopping", "쇼핑",
            "festival", "축제·행사",
            "accommodation", "숙소");

    // 언어 코드(재단 언어판 7개 + 수집 언어) > 한국어 (frontend core/languageLabels.ts 와 같은 목록)
    private static final Map<String, String> LANGUAGE_NAME_BY_CODE = Map.ofEntries(
            Map.entry("ko", "한국어"),
            Map.entry("en", "영어"),
            Map.entry("ja", "일본어"),
            Map.entry("zh", "중국어"),
            Map.entry("zh-CN", "중국어 간체"),
            Map.entry("zh-TW", "중국어 번체"),
            Map.entry("ru", "러시아어"),
            Map.entry("ms", "말레이어"),
            Map.entry("hi", "힌디어"),
            Map.entry("id", "인도네시아어"),
            Map.entry("th", "태국어"),
            Map.entry("vi", "베트남어"),
            Map.entry("es", "스페인어"),
            Map.entry("fr", "프랑스어"),
            Map.entry("de", "독일어"),
            Map.entry("pt", "포르투갈어"),
            Map.entry("ar", "아랍어"),
            Map.entry("tl", "타갈로그어"),
            Map.entry("other", "기타"),
            Map.entry("unknown", "언어 미상"));

    private KoreanCodeLabels() {
    }

    /**
     * 분류 코드(restaurant) > 한국어 이름(음식점), null이면 빈 문자열
     */
    public static String toCategoryName(String categoryCode) {
        if (categoryCode == null) {
            return "";
        }
        return CATEGORY_NAME_BY_CODE.getOrDefault(categoryCode.toLowerCase(), categoryCode);
    }

    /**
     * 언어 코드(ms) > 한국어 이름(말레이어), 지역이 붙은 모르는 코드(en-US)는 앞부분(en)으로 다시 찾음
     */
    public static String toLanguageName(String languageCode) {
        if (languageCode == null) {
            return LANGUAGE_NAME_BY_CODE.get("unknown");
        }
        String knownName = LANGUAGE_NAME_BY_CODE.get(languageCode);
        if (knownName != null) {
            return knownName;
        }
        String baseLanguageCode = languageCode.split("[-_]")[0].toLowerCase();
        return LANGUAGE_NAME_BY_CODE.getOrDefault(baseLanguageCode, languageCode);
    }
}
