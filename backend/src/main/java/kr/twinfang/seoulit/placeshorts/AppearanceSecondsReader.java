package kr.twinfang.seoulit.placeshorts;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.OptionalInt;
import org.springframework.stereotype.Component;

/**
 * 저장된 분석 응답 JSON에서 장소 언급의 첫 등장 초 읽기: timeline.places[placeMentionId].appearances[].startSeconds 중 최솟값
 * 타임라인이 없거나 등장 구간이 비면 빈 값 (시점을 모르는 영상은 노출하지 않음)
 */
@Component
public class AppearanceSecondsReader {

    private final ObjectMapper objectMapper;

    public AppearanceSecondsReader(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public OptionalInt readFirstAppearanceSeconds(String responseJson, long placeMentionId) {
        JsonNode placeAppearances;
        try {
            placeAppearances = objectMapper.readTree(responseJson).path("timeline").path("places");
        } catch (JsonProcessingException exception) {
            return OptionalInt.empty();
        }
        double earliestSeconds = Double.MAX_VALUE;
        for (JsonNode placeAppearance : placeAppearances) {
            if (placeAppearance.path("placeMentionId").asLong(-1) != placeMentionId) {
                continue;
            }
            for (JsonNode timeRange : placeAppearance.path("appearances")) {
                JsonNode startSeconds = timeRange.path("startSeconds");
                if (startSeconds.isNumber() && startSeconds.asDouble() >= 0) {
                    earliestSeconds = Math.min(earliestSeconds, startSeconds.asDouble());
                }
            }
        }
        return earliestSeconds == Double.MAX_VALUE ? OptionalInt.empty() : OptionalInt.of((int) earliestSeconds);
    }
}
