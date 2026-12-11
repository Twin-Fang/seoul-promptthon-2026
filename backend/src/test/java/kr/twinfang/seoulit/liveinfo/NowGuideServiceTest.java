package kr.twinfang.seoulit.liveinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class NowGuideServiceTest {

    private static final String CITY_NOW_JSON = """
            {"status":"ok","areaName":"명동 관광특구","distanceMeters":174,
             "crowd":{"level":"여유","message":"사람이 몰려있을 가능성이 낮고 붐빔은 거의 느껴지지 않아요",
                      "measuredAt":"2026-12-12 14:10","populationMinimum":"7500","populationMaximum":"8000"},
             "weather":{"observedAt":"2026-12-12 14:00","temperature":"3.0","minimumTemperature":"-2",
                        "maximumTemperature":"6","precipitationMessage":"눈 또는 비 소식이 없어요."},
             "air":{"grade":"좋음","pm25":"18","pm10":"30","measuredAt":"2026-12-12 14:00","station":"중구"},
             "events":[{"name":"[서울시] 행사","period":"2026-12-01~2026-12-31"}]}
            """;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final LiveInfoService liveInfoService = mock(LiveInfoService.class);
    private final ClaudeClient claudeClient = mock(ClaudeClient.class);

    private NowGuideService createService(int dailyLimit) {
        return new NowGuideService(
                liveInfoService, claudeClient, new LiveInfoCache(), new NowGuideDailyCallLimiter(dailyLimit),
                mock(AnalysisResultStore.class), new PromptTemplateLoader());
    }

    private JsonNode read(String json) throws Exception {
        return objectMapper.readTree(json);
    }

    // 프롬프트 입력: 측정값만 전달 (안내 원문·행사·좌표 제외)
    @Test
    void buildsUserMessageWithMeasuredValuesOnly() throws Exception {
        String message = NowGuideInputBuilder.buildUserMessage(read(CITY_NOW_JSON), "ko");

        assertThat(message).startsWith("<city_now>").endsWith("</city_now>");
        assertThat(message).contains("\"language\":\"ko\"", "\"level\":\"여유\"", "\"populationMinimum\":\"7500\"",
                "\"temperatureCelsius\":\"3.0\"", "\"grade\":\"좋음\"", "\"fineDustMicrograms\":\"18\"");
        assertThat(message).doesNotContain("몰려있을", "행사", "174");
    }

    @Test
    void omitsCardsWithoutValues() throws Exception {
        String message = NowGuideInputBuilder.buildUserMessage(
                read("{\"status\":\"ok\",\"crowd\":{\"level\":\"보통\"},\"weather\":null}"), "en");

        assertThat(message).contains("\"crowd\"", "\"language\":\"en\"", "\"languageName\":\"English\"").doesNotContain("weather", "air");
    }

    @Test
    void buildsCacheKeyFromLanguageAreaAndMeasuredTimes() throws Exception {
        JsonNode cityNow = read(CITY_NOW_JSON);

        assertThat(NowGuideInputBuilder.buildCacheKey(cityNow, "ko"))
                .isEqualTo("now-guide:ko:명동 관광특구:2026-12-12 14:10|2026-12-12 14:00|2026-12-12 14:00");
        assertThat(NowGuideInputBuilder.buildCacheKey(cityNow, "en"))
                .isNotEqualTo(NowGuideInputBuilder.buildCacheKey(cityNow, "ko"));
        assertThat(NowGuideInputBuilder.buildCacheKey(read("{\"status\":\"ok\"}"), "ko"))
                .isEqualTo("now-guide:ko:-:-|-|-");
    }

    @Test
    void normalizesGuideLanguage() {
        assertThat(NowGuideInputBuilder.toGuideLanguage("en")).isEqualTo("en");
        assertThat(NowGuideInputBuilder.toGuideLanguage("EN")).isEqualTo("en");
        assertThat(NowGuideInputBuilder.toGuideLanguage("ja")).isEqualTo("ja");
        assertThat(NowGuideInputBuilder.toGuideLanguage("zh-cn")).isEqualTo("zh-CN");
        assertThat(NowGuideInputBuilder.toGuideLanguage("xx")).isEqualTo("ko");
        assertThat(NowGuideInputBuilder.toGuideLanguage(null)).isEqualTo("ko");
    }

    // 출력 정리: 이모지 제거, 입력에 없는 숫자가 든 문장은 버림, 입력의 숫자는 허용 (쉼표·소수 0)
    @Test
    void dropsInventedNumbersAndEmojiButKeepsInputNumbers() throws Exception {
        String userMessage = NowGuideInputBuilder.buildUserMessage(read(CITY_NOW_JSON), "ko");

        NowGuide cleaned = NowGuideOutputCleaner.clean(
                new NowGuide("지금은 한산해서 둘러보기 좋아요 😊", "기온은 3도예요. 체감은 영하 15도예요.", "초미세먼지 18 수준이라 걷기 좋아요"),
                userMessage);

        assertThat(cleaned.crowd()).isEqualTo("지금은 한산해서 둘러보기 좋아요");
        assertThat(cleaned.weather()).isNull();
        assertThat(cleaned.air()).isEqualTo("초미세먼지 18 수준이라 걷기 좋아요");
        assertThat(NowGuideOutputCleaner.clean(new NowGuide("", "  ", null), userMessage).hasAnyGuide()).isFalse();
        assertThat(NowGuideOutputCleaner.clean(null, userMessage).hasAnyGuide()).isFalse();
    }

    @Test
    void callsClaudeOnceAndCachesForSameMeasurement() throws Exception {
        when(liveInfoService.findCityNow(37.5, 126.9)).thenReturn(read(CITY_NOW_JSON));
        when(claudeClient.requestStructuredOutput(any(), any()))
                .thenReturn(new NowGuide("지금은 한산해요", "눈비 소식이 없어요", "공기가 맑아요"));
        NowGuideService service = createService(10);

        NowGuide firstGuide = service.findGuide(37.5, 126.9, "ko");
        NowGuide secondGuide = service.findGuide(37.5, 126.9, "ko");

        assertThat(firstGuide.crowd()).isEqualTo("지금은 한산해요");
        assertThat(secondGuide).isEqualTo(firstGuide);
        ArgumentCaptor<LlmRequest<NowGuide>> requestCaptor = forClass(LlmRequest.class);
        verify(claudeClient, times(1)).requestStructuredOutput(requestCaptor.capture(), any());
        assertThat(requestCaptor.getValue().task()).isEqualTo(LlmTask.NOW_GUIDE);
        assertThat(requestCaptor.getValue().outputType()).isEqualTo(NowGuide.class);
    }

    // 실패: 빈 안내 (화면은 원문 유지), 같은 측정은 잠시 다시 호출하지 않음
    @Test
    void returnsEmptyGuideWhenClaudeFailsAndDoesNotRetryImmediately() throws Exception {
        when(liveInfoService.findCityNow(37.5, 126.9)).thenReturn(read(CITY_NOW_JSON));
        when(claudeClient.requestStructuredOutput(any(), any())).thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));
        NowGuideService service = createService(10);

        assertThat(service.findGuide(37.5, 126.9, "ko").hasAnyGuide()).isFalse();
        assertThat(service.findGuide(37.5, 126.9, "ko").hasAnyGuide()).isFalse();
        verify(claudeClient, times(1)).requestStructuredOutput(any(), any());
    }

    @Test
    void skipsClaudeWhenNoMeasuredValueOrDailyLimitReached() throws Exception {
        when(liveInfoService.findCityNow(1.0, 1.0)).thenReturn(read("{\"status\":\"unavailable\"}"));
        when(liveInfoService.findCityNow(37.5, 126.9)).thenReturn(read(CITY_NOW_JSON));
        NowGuideService service = createService(0);

        assertThat(service.findGuide(1.0, 1.0, "ko").hasAnyGuide()).isFalse();
        assertThat(service.findGuide(37.5, 126.9, "ko").hasAnyGuide()).isFalse();
        verify(claudeClient, never()).requestStructuredOutput(any(), any());
    }

    
    @Nested
    class LiveInfoServiceTest {

    private final VisitSeoulMcpClient client = mock(VisitSeoulMcpClient.class);
    private final LiveInfoService service = new LiveInfoService(
            client, mock(AnalysisResultStore.class), new LiveInfoCache(), new TransitDailyCallLimiter(2));

    @Test
    void answersUnavailableWhenDataServerFails() {
        when(client.fetchCityNow(anyDouble(), anyDouble(), any())).thenReturn(Optional.empty());

        assertThat(service.findCityNow(37.57, 126.99).path("status").asText()).isEqualTo("unavailable");
    }

    @Test
    void rejectsCoordinatesOutOfRange() {
        assertThatThrownBy(() -> service.findTransit(137.0, 126.99)).isInstanceOf(SeoulitException.class);
    }

    @Test
    void hidesUnknownOpenStatus() throws Exception {
        when(client.fetchPlace(any(), any(), any()))
                .thenReturn(Optional.of(new ObjectMapper().readTree("{\"openStatus\":null}")));

        assertThat(service.findOpenStatus("tour-1").openStatus()).isNull();
    }

    @Test
    void readsOpenStatusAndCachesIt() throws Exception {
        when(client.fetchPlace(any(), any(), any())).thenReturn(Optional.of(new ObjectMapper().readTree(
                "{\"openStatus\":{\"state\":\"open\",\"opensAt\":null,\"closesAt\":\"22:00\"}}")));

        assertThat(service.findOpenStatus("tour-2").openStatus().closesAt()).isEqualTo("22:00");
        service.findOpenStatus("tour-2");
        verify(client, times(1)).fetchPlace(any(), any(), any());
    }

    // 하루 상한(테스트 2회) 초과 시 외부 호출 없이 unavailable, 보관하지 않음
    @Test
    void answersUnavailableWithoutCallingDataServerOverTransitDailyLimit() throws Exception {
        when(client.fetchTransit(anyDouble(), anyDouble(), any()))
                .thenReturn(Optional.of(new ObjectMapper().readTree("{\"status\":\"ok\"}")));

        assertThat(service.findTransit(37.5701, 126.9901).path("status").asText()).isEqualTo("ok");
        assertThat(service.findTransit(37.5702, 126.9902).path("status").asText()).isEqualTo("ok");
        assertThat(service.findTransit(37.5703, 126.9903).path("status").asText()).isEqualTo("unavailable");
        assertThat(service.findTransit(37.5703, 126.9903).path("status").asText()).isEqualTo("unavailable");

        verify(client, times(2)).fetchTransit(anyDouble(), anyDouble(), any());
    }

    // 보관값을 돌려주는 요청은 하루 상한을 쓰지 않음
    @Test
    void doesNotSpendTransitLimitOnCachedAnswer() throws Exception {
        when(client.fetchTransit(anyDouble(), anyDouble(), any()))
                .thenReturn(Optional.of(new ObjectMapper().readTree("{\"status\":\"ok\"}")));

        for (int requestNumber = 0; requestNumber < 5; requestNumber++) {
            assertThat(service.findTransit(37.5701, 126.9901).path("status").asText()).isEqualTo("ok");
        }

        verify(client, times(1)).fetchTransit(anyDouble(), anyDouble(), any());
    }

    @Test
    void doesNotCallTransitWhenLimitIsZero() {
        LiveInfoService zeroLimitService = new LiveInfoService(
                client, mock(AnalysisResultStore.class), new LiveInfoCache(), new TransitDailyCallLimiter(0));

        assertThat(zeroLimitService.findTransit(37.57, 126.99).path("status").asText()).isEqualTo("unavailable");
        verify(client, never()).fetchTransit(anyDouble(), anyDouble(), any());
    }

    // 같은 지점 동시 요청은 데이터 서버 호출 1건
    @Test
    void mergesConcurrentRequestsForSamePoint() throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        when(client.fetchCityNow(anyDouble(), anyDouble(), any())).thenAnswer(invocation -> {
            release.await(5, TimeUnit.SECONDS);
            return Optional.of(new ObjectMapper().readTree("{\"status\":\"ok\"}"));
        });
        ExecutorService executor = Executors.newFixedThreadPool(8);
        try {
            var futures = IntStream.range(0, 8)
                    .mapToObj(requestNumber -> executor.submit(() -> service.findCityNow(37.57, 126.99)))
                    .toList();
            Thread.sleep(300);
            release.countDown();
            for (var future : futures) {
                assertThat(future.get().path("status").asText()).isEqualTo("ok");
            }
        } finally {
            executor.shutdown();
        }

        verify(client, times(1)).fetchCityNow(anyDouble(), anyDouble(), any());
    }
}
}
