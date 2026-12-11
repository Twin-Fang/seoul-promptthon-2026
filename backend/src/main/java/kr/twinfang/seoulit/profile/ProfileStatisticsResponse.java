package kr.twinfang.seoulit.profile;

import java.util.List;

/**
 * 익명 프로필 집계 응답
 */
public record ProfileStatisticsResponse(int totalCount, int minimumGroupSize, List<Group> groups) {

    // dimension: countryCode, ageGroup, gender, interest, condition
    public record Group(String dimension, String value, long count) {
    }
}
