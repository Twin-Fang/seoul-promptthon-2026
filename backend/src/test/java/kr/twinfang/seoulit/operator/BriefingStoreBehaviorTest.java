package kr.twinfang.seoulit.operator;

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
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import org.junit.jupiter.api.Test;

/**
 * 브리핑 저장: 같은 digest 는 Claude 0회, digest 가 바뀌면 이전 결과 먼저 반환 후 1회 생성, 동시 요청은 1회 생성
 */
class BriefingStoreBehaviorTest {

    private static final Instant NOW = Instant.parse("2026-12-12T00:00:00Z");

    private final OperatorTodoService todoService = mock(OperatorTodoService.class);
    private final OperatorAreaService areaService = mock(OperatorAreaService.class);
    private final OperatorUpdateService updateService = mock(OperatorUpdateService.class);
    private final ClaudeClient claudeClient = mock(ClaudeClient.class);
    private final InMemoryBriefingStore store = new InMemoryBriefingStore();
    // 뒤 갱신 작업을 모아 두었다가 테스트가 직접 실행
    private final List<Runnable> queuedRefreshTasks = new ArrayList<>();
    private Instant now = NOW;
    private final Clock clock = new Clock() {
        @Override public ZoneId getZone() { return ZoneId.of("Asia/Seoul"); }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    };

    private OperatorBriefingService newService(java.util.concurrent.Executor refreshExecutor) {
        return new OperatorBriefingService(
                todoService, areaService, updateService, new OperatorBriefingDigestBuilder(new ObjectMapper()),
                claudeClient, mock(CallLogRecorder.class), new PromptTemplateLoader(), store, clock, refreshExecutor);
    }

    private void givenPlace(String name, int viewCount) {
        OperatorVideo video = new OperatorVideo(1L, "제목", "https://example.com", "채널", 10L, "ja",
                LocalDate.of(2026, 12, 1), "근거");
        TodoItem item = new TodoItem("a", name, List.of(name), "market", "종로구", viewCount, 1,
                Map.of(), "이유", List.of(), null, null, false, List.of(video));
        when(todoService.findTodos()).thenReturn(new TodoResponse(LocalDate.of(2026, 9, 12), LocalDate.of(2026, 12, 12),
                1, true, 0, List.of(item), List.of(), List.of(), List.of()));
        when(areaService.findAreas()).thenReturn(new AreaResponse(false, 0, 0, 0, 0, 0, List.of(), List.of()));
        when(updateService.findUpdates(1)).thenReturn(new UpdateResponse(false, 1, 20, false, 0, List.of()));
    }

    private void givenClaudeSummary(String summary, String sentence) {
        when(claudeClient.requestStructuredOutput(any(), any())).thenReturn(new OperatorBriefingDraft(
                summary, List.of(new OperatorBriefingDraft.Section("POPULAR_PLACE", List.of(sentence)))));
    }

    @Test
    void sameDigestAfterRestartReturnsSavedBriefingWithoutCallingClaude() {
        givenPlace("광장시장", 100);
        givenClaudeSummary("광장시장 100", "광장시장 영상 1건");
        BriefingResponse first = newService(Runnable::run).findBriefing();
        assertThat(first.isAvailable()).isTrue();

        // 재시작: 새 서비스, 같은 저장소
        ClaudeClient untouchedClient = mock(ClaudeClient.class);
        OperatorBriefingService restarted = new OperatorBriefingService(
                todoService, areaService, updateService, new OperatorBriefingDigestBuilder(new ObjectMapper()),
                untouchedClient, mock(CallLogRecorder.class), new PromptTemplateLoader(), store, clock, Runnable::run);
        BriefingResponse second = restarted.findBriefing();

        assertThat(second).isEqualTo(first);
        verify(untouchedClient, never()).requestStructuredOutput(any(), any());
    }

    @Test
    void changedDigestReturnsPreviousFirstThenGeneratesOnce() {
        givenPlace("광장시장", 100);
        givenClaudeSummary("광장시장 100", "광장시장 영상 1건");
        OperatorBriefingService service = newService(queuedRefreshTasks::add);
        BriefingResponse previous = service.findBriefing();

        givenPlace("성수", 500);
        givenClaudeSummary("성수 500", "성수 영상 1건");
        now = now.plus(Duration.ofMinutes(6));
        BriefingResponse whileChanged = service.findBriefing();
        // 같은 시점의 추가 요청은 갱신을 또 시작하지 않음
        service.findBriefing();

        assertThat(whileChanged).isEqualTo(previous);
        assertThat(queuedRefreshTasks).hasSize(1);
        verify(claudeClient, times(1)).requestStructuredOutput(any(), any());

        queuedRefreshTasks.get(0).run();

        verify(claudeClient, times(2)).requestStructuredOutput(any(), any());
        assertThat(service.findBriefing().summary()).isEqualTo("성수 500");
    }

    @Test
    void concurrentRequestsWithoutSavedBriefingGenerateOnce() throws Exception {
        givenPlace("광장시장", 100);
        CountDownLatch claudeEntered = new CountDownLatch(1);
        CountDownLatch releaseClaude = new CountDownLatch(1);
        when(claudeClient.requestStructuredOutput(any(), any())).thenAnswer(invocation -> {
            claudeEntered.countDown();
            releaseClaude.await(5, TimeUnit.SECONDS);
            return new OperatorBriefingDraft(
                    "광장시장 100", List.of(new OperatorBriefingDraft.Section("POPULAR_PLACE", List.of("광장시장 영상 1건"))));
        });
        OperatorBriefingService service = newService(Runnable::run);
        ExecutorService requestThreads = Executors.newFixedThreadPool(6);
        try {
            List<Future<BriefingResponse>> futures = new ArrayList<>();
            futures.add(requestThreads.submit(service::findBriefing));
            assertThat(claudeEntered.await(5, TimeUnit.SECONDS)).isTrue();
            for (int index = 0; index < 5; index++) {
                futures.add(requestThreads.submit(service::findBriefing));
            }
            releaseClaude.countDown();
            for (Future<BriefingResponse> future : futures) {
                assertThat(future.get(10, TimeUnit.SECONDS).isAvailable()).isTrue();
            }
        } finally {
            requestThreads.shutdownNow();
        }

        verify(claudeClient, times(1)).requestStructuredOutput(any(), any());
    }

    @Test
    void tooLongSummaryIsRetriedOnceAndShortOneIsSaved() {
        givenPlace("광장시장", 100);
        String longSummary = "광장시장 영상이 가장 많이 나왔고 다른 장소도 많이 나왔으며 확인 필요 항목을 먼저 확인하고 번역도 채워야 합니다 100";
        OperatorBriefingDraft.Section section =
                new OperatorBriefingDraft.Section("POPULAR_PLACE", List.of("광장시장 영상 1건"));
        when(claudeClient.requestStructuredOutput(any(), any()))
                .thenReturn(new OperatorBriefingDraft(longSummary, List.of(section)))
                .thenReturn(new OperatorBriefingDraft("광장시장 영상이 가장 많이 나왔고, 100건부터 채워야 합니다.", List.of(section)));

        BriefingResponse briefing = newService(Runnable::run).findBriefing();

        verify(claudeClient, times(2)).requestStructuredOutput(any(), any());
        assertThat(briefing.summary()).isEqualTo("광장시장 영상이 가장 많이 나왔고, 100건부터 채워야 합니다.");
    }

    @Test
    void changedPromptRegeneratesSavedBriefing() {
        givenPlace("광장시장", 100);
        givenClaudeSummary("광장시장 100", "광장시장 영상 1건");
        newService(Runnable::run).findBriefing();
        verify(claudeClient, times(1)).requestStructuredOutput(any(), any());

        // 같은 digest, 다른 프롬프트: 즉시 저장본을 주고 뒤 갱신에서 다시 생성
        PromptTemplateLoader changedPromptLoader = mock(PromptTemplateLoader.class);
        when(changedPromptLoader.loadPrompt(any())).thenReturn("바뀐 프롬프트");
        givenClaudeSummary("광장시장 새 결론 100", "광장시장 영상 1건");
        OperatorBriefingService service = new OperatorBriefingService(
                todoService, areaService, updateService, new OperatorBriefingDigestBuilder(new ObjectMapper()),
                claudeClient, mock(CallLogRecorder.class), changedPromptLoader, store, clock, Runnable::run);
        service.findBriefing();

        verify(claudeClient, times(2)).requestStructuredOutput(any(), any());
        assertThat(store.findLatest().orElseThrow().response().summary()).isEqualTo("광장시장 새 결론 100");
    }
}
