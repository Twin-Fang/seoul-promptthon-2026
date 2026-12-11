package kr.twinfang.seoulit.operator;

import static kr.twinfang.seoulit.operator.OperatorBriefingDigestBuilderTest.noUpdates;
import static kr.twinfang.seoulit.operator.OperatorBriefingDigestBuilderTest.todoItem;
import static kr.twinfang.seoulit.operator.OperatorBriefingDigestBuilderTest.todoResponse;
import static kr.twinfang.seoulit.operator.OperatorBriefingDigestBuilderTest.unavailableAreas;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Collections;
import java.util.List;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/**
 * 운영자 브리핑: 정상 생성, 형식·숫자 검증, 실패 시 사용 불가, 캐시, 빈 입력
 * 실제 Claude 호출 없이 가짜 ClaudeClient 사용
 */
class OperatorBriefingServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-12T00:00:00Z");

    private final OperatorTodoService todoService = mock(OperatorTodoService.class);
    private final OperatorAreaService areaService = mock(OperatorAreaService.class);
    private final OperatorUpdateService updateService = mock(OperatorUpdateService.class);
    private final ClaudeClient claudeClient = mock(ClaudeClient.class);
    private final CallLogRecorder callLogRecorder = mock(CallLogRecorder.class);
    private MutableClock clock;
    private OperatorBriefingService briefingService;

    // 테스트에서 시간을 옮길 수 있는 시계
    private static final class MutableClock extends Clock {
        private Instant now = NOW;

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override public ZoneId getZone() { return ZoneId.of("Asia/Seoul"); }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    @BeforeEach
    void setUp() {
        clock = new MutableClock();
        briefingService = new OperatorBriefingService(
                todoService, areaService, updateService, new OperatorBriefingDigestBuilder(new ObjectMapper()),
                claudeClient, callLogRecorder, new PromptTemplateLoader(), clock);
        when(areaService.findAreas()).thenReturn(unavailableAreas());
        when(updateService.findUpdates(1)).thenReturn(noUpdates());
        when(todoService.findTodos()).thenReturn(todoResponse(
                List.of(todoItem("a", "광장시장", 2310000, 18, List.of())), List.of(), List.of(), List.of()));
    }

    private void claudeReturns(OperatorBriefingDraft draft) {
        when(claudeClient.requestStructuredOutput(any(), any())).thenReturn(draft);
    }

    private static OperatorBriefingDraft validDraft() {
        return new OperatorBriefingDraft(
                "광장시장이 조회 231만으로 가장 많이 본 곳",
                List.of("광장시장 영상 18건"),
                List.of("광장시장 새로 만들 콘텐츠를 제작한다"));
    }

    @Test
    void returnsParsedBriefingWithSeoulOffsetTime() {
        claudeReturns(validDraft());

        BriefingResponse briefing = briefingService.findBriefing();

        assertThat(briefing.isAvailable()).isTrue();
        assertThat(briefing.generatedAt()).isEqualTo("2026-12-12T09:00:00+09:00");
        assertThat(briefing.summary()).isEqualTo("광장시장이 조회 231만으로 가장 많이 본 곳");
        assertThat(briefing.highlights()).containsExactly("광장시장 영상 18건");
        assertThat(briefing.priorities()).containsExactly("광장시장 새로 만들 콘텐츠를 제작한다");
    }

    @Test
    @SuppressWarnings("unchecked")
    void sendsDigestInsideTagWithReportSummaryModelSetting() {
        claudeReturns(validDraft());

        briefingService.findBriefing();

        ArgumentCaptor<LlmRequest<OperatorBriefingDraft>> requestCaptor = ArgumentCaptor.forClass(LlmRequest.class);
        verify(claudeClient).requestStructuredOutput(requestCaptor.capture(), any());
        LlmRequest<OperatorBriefingDraft> request = requestCaptor.getValue();
        assertThat(request.task()).isEqualTo(LlmTask.REPORT_SUMMARY);
        assertThat(request.userMessage()).startsWith("<digest>").endsWith("</digest>").contains("광장시장");
        assertThat(request.systemPrompt()).contains("digest");
    }

    @Test
    void rejectsEmptySummary() {
        claudeReturns(new OperatorBriefingDraft(" ", List.of("광장시장 영상 18건"), List.of("광장시장 점검한다")));

        assertUnavailable(briefingService.findBriefing());
    }

    @Test
    void rejectsListSizeOutOfRange() {
        claudeReturns(new OperatorBriefingDraft("요약", List.of(), List.of("광장시장 점검한다")));
        assertUnavailable(briefingService.findBriefing());

        clock.advance(Duration.ofHours(7));
        claudeReturns(new OperatorBriefingDraft("요약", List.of("가", "나", "다", "라", "마", "바"), List.of("광장시장 점검한다")));
        assertUnavailable(briefingService.findBriefing());
    }

    @Test
    void rejectsTooLongSentenceAndNullElement() {
        claudeReturns(new OperatorBriefingDraft("가".repeat(121), List.of("광장시장"), List.of("광장시장 점검한다")));
        assertUnavailable(briefingService.findBriefing());

        clock.advance(Duration.ofHours(7));
        claudeReturns(new OperatorBriefingDraft("요약", List.of("나".repeat(101)), List.of("광장시장 점검한다")));
        assertUnavailable(briefingService.findBriefing());

        clock.advance(Duration.ofHours(7));
        claudeReturns(new OperatorBriefingDraft("요약", Collections.singletonList(null), List.of("광장시장 점검한다")));
        assertUnavailable(briefingService.findBriefing());
    }

    @Test
    void rejectsNumberNotInDigest() {
        claudeReturns(new OperatorBriefingDraft("광장시장 영상 99건", List.of("광장시장 영상 18건"), List.of("광장시장 점검한다")));

        assertUnavailable(briefingService.findBriefing());
    }

    @Test
    void returnsUnavailableWhenClaudeFails() {
        when(claudeClient.requestStructuredOutput(any(), any()))
                .thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));

        assertUnavailable(briefingService.findBriefing());
    }

    @Test
    void returnsUnavailableWhenInputLoadingFails() {
        when(todoService.findTodos()).thenThrow(new IllegalStateException("db down"));

        assertUnavailable(briefingService.findBriefing());
        verify(claudeClient, never()).requestStructuredOutput(any(), any());
    }

    @Test
    void secondCallWithSameDigestDoesNotCallClaudeAgain() {
        claudeReturns(validDraft());

        BriefingResponse first = briefingService.findBriefing();
        clock.advance(Duration.ofHours(5));
        BriefingResponse second = briefingService.findBriefing();

        assertThat(second).isEqualTo(first);
        verify(claudeClient, times(1)).requestStructuredOutput(any(), any());
    }

    @Test
    void callsClaudeAgainAfterCacheExpires() {
        claudeReturns(validDraft());

        briefingService.findBriefing();
        clock.advance(Duration.ofHours(6).plusMinutes(1));
        briefingService.findBriefing();

        verify(claudeClient, times(2)).requestStructuredOutput(any(), any());
    }

    @Test
    void callsClaudeAgainWhenDigestChanges() {
        claudeReturns(validDraft());

        briefingService.findBriefing();
        when(todoService.findTodos()).thenReturn(todoResponse(
                List.of(todoItem("b", "성수", 500, 3, List.of())), List.of(), List.of(), List.of()));
        briefingService.findBriefing();

        verify(claudeClient, times(2)).requestStructuredOutput(any(), any());
    }

    @Test
    void doesNotCallClaudeWhenAllInputsAreEmpty() {
        when(todoService.findTodos()).thenReturn(todoResponse(List.of(), List.of(), List.of(), List.of()));

        BriefingResponse briefing = briefingService.findBriefing();

        assertUnavailable(briefing);
        verify(claudeClient, never()).requestStructuredOutput(any(), any());
    }

    private void assertUnavailable(BriefingResponse briefing) {
        assertThat(briefing.isAvailable()).isFalse();
        assertThat(briefing.summary()).isEmpty();
        assertThat(briefing.highlights()).isEmpty();
        assertThat(briefing.priorities()).isEmpty();
    }
}
