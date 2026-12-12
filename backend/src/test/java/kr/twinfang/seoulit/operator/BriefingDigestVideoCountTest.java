package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import org.junit.jupiter.api.Test;

/**
 * 브리핑 digest: 영상 언어별 영상 수는 영상 기준(장소 수와 무관), 새로 등장 지역은 최근 4주 3개 이상만
 */
class BriefingDigestVideoCountTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final OperatorBriefingDigestBuilder digestBuilder = new OperatorBriefingDigestBuilder(objectMapper);

    private static OperatorVideo video(long videoId, String language) {
        return new OperatorVideo(videoId, "제목", "https://example.com", "채널", 10L, language,
                LocalDate.of(2026, 12, 1), "근거");
    }

    private static TodoItem item(String placeKey, OperatorVideo... videos) {
        return new TodoItem(placeKey, placeKey, List.of(placeKey), "cafe", "성수동", 100, videos.length,
                Map.of(), "이유", List.of(), null, null, false, List.of(videos));
    }

    private static TodoResponse todos(TodoItem... newContent) {
        return new TodoResponse(LocalDate.of(2026, 9, 12), LocalDate.of(2026, 12, 12), 2, true, 0,
                List.of(newContent), List.of(), List.of(), List.of());
    }

    private static UpdateResponse noUpdates() {
        return new UpdateResponse(false, 1, 20, false, 0, List.of());
    }

    private static AreaResponse areasOf(TrendArea... areas) {
        return new AreaResponse(true, 10, 3, 2.0, 0, 0, List.of(areas), List.of());
    }

    private static TrendArea newlyAppearedArea(String name, int recentVideoCount) {
        return new TrendArea(name, 0, 0, recentVideoCount, List.of(), recentVideoCount, 0, recentVideoCount, false,
                Map.of(), List.of(), 0, List.of());
    }

    @Test
    void countsAVideoOnceEvenWhenItNamesSeveralPlaces() throws Exception {
        // 일본어 영상 1(장소 3곳), 일본어 영상 2(장소 2곳), 스페인어 영상 3(장소 1곳) > 영상 3개
        TodoResponse todos = todos(
                item("a", video(1, "ja"), video(2, "ja")),
                item("b", video(1, "ja")),
                item("c", video(1, "ja"), video(2, "ja"), video(3, "es")));

        JsonNode digest = objectMapper.readTree(digestBuilder.build(todos, areasOf(), noUpdates()).orElseThrow());

        JsonNode countByLanguage = digest.get("videoCountByLanguage");
        assertThat(countByLanguage.get("일본어").asInt()).isEqualTo(2);
        assertThat(countByLanguage.get("스페인어").asInt()).isEqualTo(1);
        assertThat(countByLanguage.size()).isEqualTo(2);
    }

    @Test
    void groupsVideosWithoutLanguageUnderUnknown() throws Exception {
        TodoResponse todos = todos(item("a", video(1, null), video(2, " ")));

        JsonNode digest = objectMapper.readTree(digestBuilder.build(todos, areasOf(), noUpdates()).orElseThrow());

        int totalVideoCount = 0;
        for (JsonNode count : digest.get("videoCountByLanguage")) {
            totalVideoCount += count.asInt();
        }
        assertThat(totalVideoCount).isEqualTo(2);
    }

    @Test
    void leavesOutNewlyAppearedAreaWithFewerThanThreeRecentVideos() throws Exception {
        TodoResponse todos = todos(item("a", video(1, "ja")));
        AreaResponse areas = areasOf(newlyAppearedArea("명동", 1), newlyAppearedArea("성수동", 3));

        String digestJson = digestBuilder.build(todos, areas, noUpdates()).orElseThrow();

        JsonNode trendingAreas = objectMapper.readTree(digestJson).get("trendingAreas");
        assertThat(trendingAreas).extracting(node -> node.get("name").asText()).containsExactly("성수동");
        assertThat(digestBuilder.hasTrendingAreas(digestJson)).isTrue();
    }

    @Test
    void reportsNoTrendingAreasWhenOnlySmallSamplesRemain() {
        TodoResponse todos = todos(item("a", video(1, "ja")));

        String digestJson = digestBuilder.build(todos, areasOf(newlyAppearedArea("명동", 1)), noUpdates()).orElseThrow();

        assertThat(digestBuilder.hasTrendingAreas(digestJson)).isFalse();
    }
}
