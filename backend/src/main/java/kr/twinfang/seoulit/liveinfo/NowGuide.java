package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

/**
 * 지금 상황 카드별 안내 (Claude 구조화 출력 형태이자 API 응답): 없는 카드는 빈 문자열 또는 null
 */
public record NowGuide(
        @JsonPropertyDescription("1 to 2 short sentences about crowding, empty string if no crowd data") String crowd,
        @JsonPropertyDescription("1 to 2 short sentences about weather, empty string if no weather data") String weather,
        @JsonPropertyDescription("1 to 2 short sentences about air quality, empty string if no air data") String air) {

    public static NowGuide empty() {
        return new NowGuide(null, null, null);
    }

    public boolean hasAnyGuide() {
        return crowd != null || weather != null || air != null;
    }
}
