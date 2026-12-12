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
 * 브리핑: 뜨는 지역이 없으면 Claude 가 만든 "뜨는 지역" 소제목을 빼고, 있으면 남김
 */
class BriefingTrendingSectionTest {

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
    void dropsTrendingAreaSectionWhenThereAreNoTrendingAreas() {
        givenAreas(new AreaResponse(true, 5, 3, 2.0, 0, 0,
                List.of(new TrendArea("명동", 0, 0, 1, List.of(), 1, 0, 1.0, false, Map.of(), List.of(), 0, List.of())),
                List.of()));

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.sections()).extracting(BriefingSection::topic).containsExactly("POPULAR_PLACE");
    }

    @Test
    void keepsTrendingAreaSectionWhenAreaIsTrending() {
        givenAreas(new AreaResponse(true, 5, 3, 2.0, 0, 0,
                List.of(new TrendArea("명동", 0, 0, 4, List.of(), 4, 0, 4.0, false, Map.of(), List.of(), 0, List.of())),
                List.of()));

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.sections()).extracting(BriefingSection::topic)
                .containsExactly("POPULAR_PLACE", "TRENDING_AREA");
    }
}
