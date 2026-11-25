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

    // 언어 코드(재단 언어판 7개 + 수집 언어) > 한국어
    private static final Map<String, String> LANGUAGE_NAME_BY_CODE = Map.of(
            "ko", "한국어",
            "en", "영어",
            "ja", "일본어",
            "zh", "중국어",
            "zh-CN", "중국어 간체",
            "zh-TW", "중국어 번체",
            "ru", "러시아어",
            "ms", "말레이어",
            "other", "기타",
            "unknown", "언어 미상");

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
     * 언어 코드(ms) > 한국어 이름(말레이어)
     */
    public static String toLanguageName(String languageCode) {
        return LANGUAGE_NAME_BY_CODE.getOrDefault(languageCode, languageCode);
    }
}
