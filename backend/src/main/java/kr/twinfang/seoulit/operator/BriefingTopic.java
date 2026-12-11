package kr.twinfang.seoulit.operator;

import java.util.Arrays;

/**
 * 브리핑 소제목 4개 (표시 순서): 많이 나온 장소, 뜨는 지역, 영상 언어, 비짓서울 보완할 점
 */
enum BriefingTopic {
    POPULAR_PLACE,
    TRENDING_AREA,
    VIDEO_LANGUAGE,
    VISIT_SEOUL_GAP;

    static boolean isKnown(String topic) {
        return Arrays.stream(values()).anyMatch(candidate -> candidate.name().equals(topic));
    }
}
