package kr.twinfang.seoulit.extraction;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import java.util.List;

/**
 * S2가 함께 뽑는 영상 요약 정보 (글에 적힌 것만, 없으면 빈 배열·빈 문자열)
 * 제한: summary 120자, themes 5개, hashtags 10개, foods 8개, tips 3개
 */
public record VideoInsight(
        @JsonPropertyDescription("One English sentence summarizing the video, 120 characters or fewer;"
                        + " empty string if the text says too little")
                String summary,
        @JsonPropertyDescription("Up to 5 short lowercase English travel themes, e.g. cafe hopping, palace")
                List<String> themes,
        @JsonPropertyDescription("Up to 10 hashtags copied from the video text, each starting with #")
                List<String> hashtags,
        @JsonPropertyDescription("Up to 8 foods or drinks named in the video text") List<FoodMention> foods,
        @JsonPropertyDescription("Up to 3 practical tips stated in the video text, in English") List<String> tips) {

    /**
     * 음식 1건 (placeName: 그 음식을 먹은 장소, 모르면 빈 문자열)
     */
    public record FoodMention(
            @JsonPropertyDescription("Food or drink name in lowercase English") String name,
            @JsonPropertyDescription("nameOriginal of the place where it is eaten, empty string if unknown")
                    String placeName) {
    }

    public static VideoInsight createEmpty() {
        return new VideoInsight(null, List.of(), List.of(), List.of(), List.of());
    }
}
