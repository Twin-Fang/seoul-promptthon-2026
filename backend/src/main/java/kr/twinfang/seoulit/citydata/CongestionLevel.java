package kr.twinfang.seoulit.citydata;

import java.util.Map;

/**
 * 혼잡 단계 순서: 여유 0 < 보통 1 < 약간 붐빔 2 < 붐빔 3 (모르는 값은 가장 뒤)
 */
public final class CongestionLevel {

    private static final Map<String, Integer> RANK_BY_LEVEL = Map.of("여유", 0, "보통", 1, "약간 붐빔", 2, "붐빔", 3);
    private static final int UNKNOWN_LEVEL_RANK = 4;

    private CongestionLevel() {
    }

    public static int toRank(String congestionLevel) {
        return congestionLevel == null
                ? UNKNOWN_LEVEL_RANK
                : RANK_BY_LEVEL.getOrDefault(congestionLevel.strip(), UNKNOWN_LEVEL_RANK);
    }
}
