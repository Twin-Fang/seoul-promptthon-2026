package kr.twinfang.seoulit.extraction;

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
}
