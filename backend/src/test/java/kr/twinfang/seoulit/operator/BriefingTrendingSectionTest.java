package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingSection;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import org.junit.jupiter.api.Test;

/**
 * 브리핑 소제목 4개 유지: 뜨는 지역이 없으면 "없음" 문장, 있으면 Claude 문장, 문장이 걸러지면 집계 문장
 */
class BriefingTrendingSectionTest {

    private static final String[] ALL_TOPICS = {"POPULAR_PLACE", "TRENDING_AREA", "VIDEO_LANGUAGE", "VISIT_SEOUL_GAP"};

    private final OperatorTodoService todoService = mock(OperatorTodoService.class);
    private final OperatorAreaService areaService = mock(OperatorAreaService.class);
    private final OperatorUpdateService updateService = mock(OperatorUpdateService.class);
    private final ClaudeClient claudeClient = mock(ClaudeClient.class);
    private final OperatorBriefingService briefingService = new OperatorBriefingService(
            todoService, areaService, updateService, new OperatorBriefingDigestBuilder(new ObjectMapper()),
            claudeClient, mock(CallLogRecorder.class), new PromptTemplateLoader(),
            new InMemoryBriefingStore(), Clock.fixed(Instant.parse("2026-12-12T00:00:00Z"), ZoneId.of("Asia/Seoul")),
            Runnable::run);

    private void givenAreas(AreaResponse areas) {
        OperatorVideo video = new OperatorVideo(1L, "제목", "https://example.com", "채널", 10L, "ja",
                LocalDate.of(2026, 12, 1), "근거");
        TodoItem item = new TodoItem("a", "광장시장", List.of("광장시장"), "market", "종로구", 100, 1,
                Map.of(), "이유", List.of(), null, null, false, List.of(video));
        when(todoService.findTodos()).thenReturn(new TodoResponse(LocalDate.of(2026, 9, 12), LocalDate.of(2026, 12, 12),
                1, true, 0, List.of(item), List.of(), List.of(), List.of()));
        when(areaService.findAreas()).thenReturn(areas);
        when(updateService.findUpdates(1)).thenReturn(new UpdateResponse(false, 1, 20, false, 0, List.of()));
        when(claudeClient.requestStructuredOutput(any(), any())).thenReturn(new OperatorBriefingDraft(
                "광장시장 영상 1건",
                List.of(
                        new OperatorBriefingDraft.Section("POPULAR_PLACE", List.of("광장시장 영상 1건")),
                        new OperatorBriefingDraft.Section("TRENDING_AREA", List.of("명동 영상 1건")))));
    }

    @Test
    void replacesTrendingAreaSentenceWhenThereAreNoTrendingAreas() {
        givenAreas(new AreaResponse(true, 5, 3, 2.0, 0, 0,
                List.of(new TrendArea("명동", 0, 0, 1, List.of(), 1, 0, 1.0, false, Map.of(), List.of(), 0, List.of())),
                List.of()));

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.sections()).extracting(BriefingSection::topic).containsExactly(ALL_TOPICS);
        assertThat(findTrendingAreaSentences(briefing)).containsExactly("최근 4주에 크게 늘거나 새로 등장한 지역은 없습니다.");
    }

    @Test
    void keepsTrendingAreaSectionWhenAreaIsTrending() {
        givenAreas(new AreaResponse(true, 5, 3, 2.0, 0, 0,
                List.of(new TrendArea("명동", 0, 0, 4, List.of(), 4, 0, 4.0, false, Map.of(), List.of(), 0, List.of())),
                List.of()));

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.sections()).extracting(BriefingSection::topic).containsExactly(ALL_TOPICS);
        assertThat(findTrendingAreaSentences(briefing)).containsExactly("명동 영상 1건");
    }

    @Test
    void keepsSentenceThatMentionsFourWeekPeriod() {
        givenAreas(createNewlyAppearedAreas());
        givenTrendingAreaSentence("명동은 최근 4주에 영상 3개가 나왔습니다.");

        assertThat(findTrendingAreaSentences(briefingService.findBriefing()))
                .containsExactly("명동은 최근 4주에 영상 3개가 나왔습니다.");
    }

    @Test
    void fillsTrendingAreaSectionWhenSentenceHasUnknownNumber() {
        givenAreas(createNewlyAppearedAreas());
        givenTrendingAreaSentence("명동은 영상 987개가 나왔습니다.");

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.sections()).extracting(BriefingSection::topic).containsExactly(ALL_TOPICS);
        assertThat(findTrendingAreaSentences(briefing)).containsExactly("명동 영상이 최근 4주에 3개 새로 나왔습니다.");
    }

    @Test
    void omitsTrendingAreaSectionWhenAreaDataIsUnavailable() {
        givenAreas(new AreaResponse(false, 0, 0, 0, 0, 0, List.of(), List.of()));

        assertThat(briefingService.findBriefing().sections()).extracting(BriefingSection::topic)
                .doesNotContain("TRENDING_AREA");
    }

    private AreaResponse createNewlyAppearedAreas() {
        return new AreaResponse(true, 5, 3, 2.0, 0, 0,
                List.of(new TrendArea("명동", 0, 0, 3, List.of(), 3, 0, 3.0, false, Map.of(), List.of(), 0, List.of())),
                List.of());
    }

    private void givenTrendingAreaSentence(String sentence) {
        when(claudeClient.requestStructuredOutput(any(), any())).thenReturn(new OperatorBriefingDraft(
                "광장시장 영상 1건", List.of(
                        new OperatorBriefingDraft.Section("POPULAR_PLACE", List.of("광장시장 영상 1건")),
                        new OperatorBriefingDraft.Section("TRENDING_AREA", List.of(sentence)))));
    }

    private List<String> findTrendingAreaSentences(BriefingResponse briefing) {
        return briefing.sections().stream()
                .filter(section -> "TRENDING_AREA".equals(section.topic()))
                .flatMap(section -> section.sentences().stream())
                .toList();
    }
}
