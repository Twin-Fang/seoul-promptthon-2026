package kr.twinfang.seoulit.officialinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

// 캐시와 "한 번에 1건" 조회
class OfficialInfoServiceCacheTest {

    private static final String CONTENT_ID = "tour-126508";
    private static final String KOREAN_PLACE = """
            {"category":"attraction","title":"경복궁","language":"ko",
             "location":{"latitude":37.5796,"longitude":126.977}}""";
    private static final String FOUND = """
            {"status":"ok","info":{"title":"Gyeongbokgung Palace"}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);

    @ParameterizedTest
    @ValueSource(strings = {FOUND, """
            {"status":"notFound","info":null}"""})
    void answersFromCacheWithoutCallingUpstreamAgain(String searchResult) throws Exception {
        givenPlace();
        givenSearchResult(searchResult);
        OfficialInfoService service = createService(8);

        OfficialInfoResponse first = service.findOfficialInfo(CONTENT_ID, "en");
        OfficialInfoResponse second = service.findOfficialInfo(CONTENT_ID, "en");

        assertThat(second).isEqualTo(first);
        verify(visitSeoulMcpClient, times(1)).fetchPlace(any(), any(), any());
        verifySearchCount(1);
    }

    @Test
    void cachesEachLanguageSeparately() throws Exception {
        givenPlace();
        givenSearchResult(FOUND);
        OfficialInfoService service = createService(8);

        service.findOfficialInfo(CONTENT_ID, "en");
        service.findOfficialInfo(CONTENT_ID, "ja");
        // 모르는 언어는 en으로 바뀌어 en 캐시를 씀
        service.findOfficialInfo(CONTENT_ID, "fr");

        verifySearchCount(2);
    }

    @ParameterizedTest
    @ValueSource(strings = {"""
            {"status":"unavailable","info":null}""", """
            {"status":"ok","info":null}"""})
    void doesNotCacheUnavailableAnswer(String searchResult) throws Exception {
        givenPlace();
        givenSearchResult(searchResult);
        OfficialInfoService service = createService(8);

        assertThat(service.findOfficialInfo(CONTENT_ID, "en").status()).isEqualTo("unavailable");
        service.findOfficialInfo(CONTENT_ID, "en");

        verifySearchCount(2);
    }

    @Test
    void doesNotCacheFailedSearchCall() throws Exception {
        givenPlace();
        when(visitSeoulMcpClient.fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any()))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(readJson(FOUND)));
        OfficialInfoService service = createService(8);

        assertThat(service.findOfficialInfo(CONTENT_ID, "en").status()).isEqualTo("unavailable");
        assertThat(service.findOfficialInfo(CONTENT_ID, "en").status()).isEqualTo("ok");
    }

    @Test
    void doesNotCacheResultOfFailedPlaceLookup() throws Exception {
        when(visitSeoulMcpClient.fetchPlace(any(), any(), any()))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(readJson(KOREAN_PLACE)));
        givenSearchResult(FOUND);
        OfficialInfoService service = createService(8);

        assertThat(service.findOfficialInfo(CONTENT_ID, "en").status()).isEqualTo("notFound");
        assertThat(service.findOfficialInfo(CONTENT_ID, "en").status()).isEqualTo("ok");
    }

    // 조회 중에 같은 요청이 오면 기다렸다가 캐시된 결과를 사용
    @Test
    void sharesOneUpstreamCallBetweenConcurrentIdenticalRequests() throws Exception {
        givenPlace();
        CountDownLatch searchStarted = new CountDownLatch(1);
        CountDownLatch searchMayFinish = new CountDownLatch(1);
        givenSlowSearch(searchStarted, searchMayFinish);
        OfficialInfoService service = createService(8);

        CompletableFuture<OfficialInfoResponse> first =
                CompletableFuture.supplyAsync(() -> service.findOfficialInfo(CONTENT_ID, "en"));
        assertThat(searchStarted.await(5, TimeUnit.SECONDS)).isTrue();
        AtomicReference<OfficialInfoResponse> second = new AtomicReference<>();
        Thread waitingRequest = new Thread(() -> second.set(service.findOfficialInfo(CONTENT_ID, "en")));
        waitingRequest.start();
        awaitTimedWaiting(waitingRequest);
        searchMayFinish.countDown();
        waitingRequest.join(5000);

        assertThat(second.get()).isEqualTo(first.get(5, TimeUnit.SECONDS));
        verifySearchCount(1);
    }

    // 차례를 타임아웃 안에 못 얻으면 부르지 않고 unavailable (대기 한도 0초로 확인)
    @Test
    void givesUpWithoutCallingWhenAnotherSearchHoldsTheTurnTooLong() throws Exception {
        givenPlace();
        CountDownLatch searchStarted = new CountDownLatch(1);
        CountDownLatch searchMayFinish = new CountDownLatch(1);
        givenSlowSearch(searchStarted, searchMayFinish);
        OfficialInfoService service = createService(0);

        CompletableFuture<OfficialInfoResponse> first =
                CompletableFuture.supplyAsync(() -> service.findOfficialInfo(CONTENT_ID, "en"));
        assertThat(searchStarted.await(5, TimeUnit.SECONDS)).isTrue();
        OfficialInfoResponse other = service.findOfficialInfo("tour-2", "en");
        searchMayFinish.countDown();

        assertThat(other.status()).isEqualTo("unavailable");
        assertThat(first.get(5, TimeUnit.SECONDS).status()).isEqualTo("ok");
        verifySearchCount(1);
    }

    private OfficialInfoService createService(int timeoutSeconds) {
        SeoulitProperties properties = mock(SeoulitProperties.class);
        when(properties.visitSeoul()).thenReturn(new SeoulitProperties.VisitSeoul("", "", timeoutSeconds));
        return new OfficialInfoService(
                visitSeoulMcpClient, mock(AnalysisResultStore.class), new OfficialInfoCache(), properties);
    }

    private void givenPlace() throws JsonProcessingException {
        when(visitSeoulMcpClient.fetchPlace(any(), any(), any())).thenReturn(Optional.of(readJson(KOREAN_PLACE)));
    }

    private void givenSearchResult(String searchResult) throws JsonProcessingException {
        when(visitSeoulMcpClient.fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any()))
                .thenReturn(Optional.of(readJson(searchResult)));
    }

    private void givenSlowSearch(CountDownLatch started, CountDownLatch mayFinish) throws JsonProcessingException {
        JsonNode found = readJson(FOUND);
        when(visitSeoulMcpClient.fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any()))
                .thenAnswer(call -> {
                    started.countDown();
                    mayFinish.await(5, TimeUnit.SECONDS);
                    return Optional.of(found);
                });
    }

    private void verifySearchCount(int count) {
        verify(visitSeoulMcpClient, times(count))
                .fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any());
    }

    private void awaitTimedWaiting(Thread thread) throws InterruptedException {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (thread.getState() != Thread.State.TIMED_WAITING && System.nanoTime() < deadline) {
            Thread.sleep(10);
        }
        assertThat(thread.getState()).isEqualTo(Thread.State.TIMED_WAITING);
    }

    private JsonNode readJson(String json) throws JsonProcessingException {
        return objectMapper.readTree(json);
    }
}
