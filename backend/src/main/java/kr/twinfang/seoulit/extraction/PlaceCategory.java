package kr.twinfang.seoulit.extraction;

import java.util.Arrays;

/**
 * 장소 분류 5종 (재단 MCP category_group과 같은 값)
 */
public enum PlaceCategory {
    ATTRACTION,
    RESTAURANT,
    SHOPPING,
    FESTIVAL,
    ACCOMMODATION;

    /**
     * 분류 > MCP·API 표기 (소문자: attraction, restaurant ...)
     */
    public String toCategoryGroup() {
        return name().toLowerCase();
    }

    /**
     * 분류 확정: 공식 데이터의 분류가 5종 중 하나면 그 값, 아니면 AI가 추정한 값 (공식 데이터가 더 믿을 만함)
     */
    public static String resolveCategoryGroup(String extractedCategoryGroup, String officialCategoryGroup) {
        boolean isOfficialKnown = officialCategoryGroup != null && Arrays.stream(values())
                .anyMatch(category -> category.toCategoryGroup().equals(officialCategoryGroup));
        return isOfficialKnown ? officialCategoryGroup : extractedCategoryGroup;
    }
}
