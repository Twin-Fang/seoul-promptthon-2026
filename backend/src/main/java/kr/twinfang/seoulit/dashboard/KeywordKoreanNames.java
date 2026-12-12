package kr.twinfang.seoulit.dashboard;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * 주제·음식 이름 > 한국어 이름 하나 (같은 뜻의 영어·한국어 표기를 집계 때 합치기 위함, 저장된 값은 바꾸지 않음)
 * 정해진 낱말 표만 사용: 대소문자·공백 무시, 표에 없는 낱말은 소문자·앞뒤 공백 정리만 하고 그대로
 */
final class KeywordKoreanNames {

    // 낱말(소문자, 공백 없음) > 한국어 이름. frontend keywordLabels.ts 의 표시용 표와 같은 이름을 씀
    private static final Map<String, String> KOREAN_NAME_BY_KEYWORD = createKoreanNameByKeyword();

    private KeywordKoreanNames() {
    }

    /**
     * 이름 1개 > 집계에 쓸 이름 (표에 있으면 한국어 이름, 없으면 소문자·앞뒤 공백 정리한 원문)
     */
    static String toAggregationName(String name) {
        String cleanedName = name.strip().toLowerCase(Locale.ROOT);
        return KOREAN_NAME_BY_KEYWORD.getOrDefault(removeWhitespace(cleanedName), cleanedName);
    }

    private static String removeWhitespace(String text) {
        return text.replaceAll("\\s+", "");
    }

    private static Map<String, String> createKoreanNameByKeyword() {
        Map<String, String> koreanNameByKeyword = new LinkedHashMap<>();
        // 한국어 이름 > 같은 뜻의 낱말들 (한국어 이름 자신 포함)
        putSynonyms(koreanNameByKeyword, "카페 투어", "cafe", "cafes", "cafe hopping", "cafe tour", "카페투어");
        putSynonyms(koreanNameByKeyword, "음식", "food", "foods", "음식");
        putSynonyms(koreanNameByKeyword, "쇼핑", "shopping", "쇼핑");
        putSynonyms(koreanNameByKeyword, "궁궐", "palace", "palaces", "궁궐");
        putSynonyms(koreanNameByKeyword, "길거리 음식", "street food", "streetfood", "길거리음식");
        putSynonyms(koreanNameByKeyword, "야경", "night view", "nightview", "야경");
        putSynonyms(koreanNameByKeyword, "전통시장", "traditional market", "전통시장");
        putSynonyms(koreanNameByKeyword, "한옥", "hanok", "한옥");
        putSynonyms(koreanNameByKeyword, "K-팝", "k-pop", "kpop", "k팝", "케이팝");
        putSynonyms(koreanNameByKeyword, "에그타르트", "egg tart", "에그타르트");
        putSynonyms(koreanNameByKeyword, "빈대떡", "bindaetteok", "빈대떡");
        putSynonyms(koreanNameByKeyword, "떡볶이", "tteokbokki", "떡볶이");
        putSynonyms(koreanNameByKeyword, "호떡", "hotteok", "호떡");
        putSynonyms(koreanNameByKeyword, "김밥", "gimbap", "kimbap", "김밥");
        putSynonyms(koreanNameByKeyword, "마약김밥", "mayak gimbap", "마약김밥");
        putSynonyms(koreanNameByKeyword, "소금빵", "salt bread", "소금빵");
        putSynonyms(koreanNameByKeyword, "김치", "kimchi", "김치");
        putSynonyms(koreanNameByKeyword, "비빔밥", "bibimbap", "비빔밥");
        putSynonyms(koreanNameByKeyword, "치킨", "fried chicken", "치킨");
        putSynonyms(koreanNameByKeyword, "라면", "ramyeon", "ramen", "라면");
        return Map.copyOf(koreanNameByKeyword);
    }

    private static void putSynonyms(Map<String, String> koreanNameByKeyword, String koreanName, String... keywords) {
        for (String keyword : keywords) {
            koreanNameByKeyword.put(removeWhitespace(keyword.toLowerCase(Locale.ROOT)), koreanName);
        }
    }
}
