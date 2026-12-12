package kr.twinfang.seoulit.officialinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.placelanguage.PlaceTextTranslator;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class OfficialInfoServiceTest {

    private static final String CONTENT_ID = "tour-126508";
    private static final String KOREAN_PLACE = """
            {"id":"tour-126508","category":"attraction","title":"경복궁","language":"ko",
             "location":{"latitude":37.5796,"longitude":126.977}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final AnalysisResultStore analysisResultStore = mock(AnalysisResultStore.class);
    private final OfficialInfoService officialInfoService = new OfficialInfoService(
            visitSeoulMcpClient, analysisResultStore, new OfficialInfoCache(), mock(SeoulitProperties.class, call ->
                    new SeoulitProperties.VisitSeoul("", "", 8)),
            new OfficialInfoLocalizer(mock(PlaceTextTranslator.class)));

    // 화면 언어가 en이어도 get_place는 ko로 부르고, 한국어 이름과 좌표를 넘김
    @Test
    void searchesByKoreanNameEvenWhenUiLanguageIsEnglish() throws Exception {
        givenPlace(KOREAN_PLACE);
        when(visitSeoulMcpClient.fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any()))
                .thenReturn(Optional.of(readJson("""
                        {"status":"ok","info":{"language":"en","title":"Gyeongbokgung Palace"}}""")));

        OfficialInfoResponse response = officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        assertThat(response.info().title()).isEqualTo("Gyeongbokgung Palace");
        verify(visitSeoulMcpClient).fetchPlace(eq(CONTENT_ID), eq("ko"), any());
        verify(visitSeoulMcpClient).fetchOfficialInfo(
                eq("경복궁"), eq(37.5796), eq(126.977), eq("en"), eq("attraction"), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"ko", "en", "ja", "zh-CN", "zh-TW", "ru"})
    void passesSupportedLanguage(String language) throws Exception {
        givenPlace(KOREAN_PLACE);
        givenSearchFails();

        officialInfoService.findOfficialInfo(CONTENT_ID, language);

        verify(visitSeoulMcpClient).fetchOfficialInfo(any(), anyDouble(), anyDouble(), eq(language), any(), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"es", "fr", "de", "ms", "zh", "", "xx"})
    void replacesUnknownLanguageWithEnglish(String language) throws Exception {
        givenPlace(KOREAN_PLACE);
        givenSearchFails();

        officialInfoService.findOfficialInfo(CONTENT_ID, language);

        verify(visitSeoulMcpClient).fetchOfficialInfo(any(), anyDouble(), anyDouble(), eq("en"), any(), any());
    }

    @Test
    void normalizesLanguageCaseAndSpacesBeforeChoosingOfficialInfoLanguage() throws Exception {
        givenPlace(KOREAN_PLACE);
        givenSearchFails();

        officialInfoService.findOfficialInfo(CONTENT_ID, " zh-cn ");
        officialInfoService.findOfficialInfo(CONTENT_ID, "EN");
        officialInfoService.findOfficialInfo(CONTENT_ID, "fr");

        verify(visitSeoulMcpClient).fetchOfficialInfo(any(), anyDouble(), anyDouble(), eq("zh-CN"), any(), any());
        verify(visitSeoulMcpClient, times(2)).fetchOfficialInfo(any(), anyDouble(), anyDouble(), eq("en"), any(), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"attraction", "restaurant", "shopping", "accommodation", "event"})
    void passesSupportedCategory(String category) throws Exception {
        givenPlace(KOREAN_PLACE.replace("\"attraction\"", "\"" + category + "\""));
        givenSearchFails();

        officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        verify(visitSeoulMcpClient).fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), eq(category), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"\"program\"", "\"unknown\"", "null"})
    void omitsUnsupportedCategory(String categoryJson) throws Exception {
        givenPlace(KOREAN_PLACE.replace("\"attraction\"", categoryJson));
        givenSearchFails();

        officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        verify(visitSeoulMcpClient).fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), isNull(), any());
    }

    // 한국어 이름이 없는 장소(language가 ko가 아님), 이름·좌표 없는 장소 > 재단 조회 안 함
    @ParameterizedTest
    @ValueSource(strings = {
        """
        {"title":"Gyeongbokgung Palace","language":"en","location":{"latitude":37.5796,"longitude":126.977}}""",
        """
        {"title":null,"language":"ko","location":{"latitude":37.5796,"longitude":126.977}}""",
        """
        {"title":"경복궁","language":"ko","location":null}"""
    })
    void returnsNotFoundWithoutSearchingWhenKoreanNameOrLocationIsMissing(String place) throws Exception {
        givenPlace(place);

        OfficialInfoResponse response = officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        assertThat(response.status()).isEqualTo("notFound");
        assertThat(response.info()).isNull();
        verifySearchNeverCalled();
    }

    // get_place 실패(없는 ID 포함) > notFound, 호출 기록은 저장
    @Test
    void returnsNotFoundAndSavesCallsWhenPlaceLookupFails() {
        when(visitSeoulMcpClient.fetchPlace(any(), any(), any())).thenReturn(Optional.empty());

        OfficialInfoResponse response = officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        assertThat(response.status()).isEqualTo("notFound");
        verifySearchNeverCalled();
        verify(analysisResultStore).saveCallsWithoutAnalysis(any());
    }

    // 재단 조회 실패 > unavailable (오류 아님), 호출 기록은 저장
    @Test
    void returnsUnavailableAndSavesCallsWhenSearchFails() throws Exception {
        givenPlace(KOREAN_PLACE);
        givenSearchFails();

        OfficialInfoResponse response = officialInfoService.findOfficialInfo(CONTENT_ID, "en");

        assertThat(response.status()).isEqualTo("unavailable");
        assertThat(response.info()).isNull();
        verify(analysisResultStore).saveCallsWithoutAnalysis(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "", " ", "tour 1", "tour_1", "tour/1", "../tour-1", "경복궁",
        "a1234567890123456789012345678901234567890123456789012345678901234"
    })
    void rejectsInvalidContentId(String contentId) {
        assertThatThrownBy(() -> officialInfoService.findOfficialInfo(contentId, "en"))
                .isInstanceOfSatisfying(SeoulitException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
        verifyNoInteractions(visitSeoulMcpClient);
    }

    // status ok > 화면에 쓰는 값만, 원문 그대로 (줄바꿈 유지)
    @Test
    void keepsOfficialTextAsIsWhenStatusIsOk() throws Exception {
        String content = """
                {"status":"ok","source":"서울 관광 (Seoul Tourism)","info":{
                  "id":"ENP000072","language":"en","title":"Gyeongbokgung Palace","summary":"Main royal palace",
                  "description":"long text","address":"161, Sajik-ro","phone":"02-3700-3900",
                  "homepage":"https://royal.khs.go.kr","officialPageUrl":"https://english.visitseoul.net/p","hours":"09:00~18:00\\r\\nLast entry 17:00",
                  "closedDays":"Tuesdays","usageFee":"Adults 3,000 won\\r\\nChildren free",
                  "subwayInfo":"Line 3","images":["https://api.visitseoul.net/1"],"tags":["palace"],"original":{}}}""";

        OfficialInfoResponse response = OfficialInfoService.toResponse(readJson(content));

        assertThat(response.status()).isEqualTo("ok");
        assertThat(response.info()).isEqualTo(new OfficialInfoResponse.Info(
                "en", "Gyeongbokgung Palace", "Main royal palace", "09:00~18:00\r\nLast entry 17:00", "Tuesdays",
                "Adults 3,000 won\r\nChildren free", "161, Sajik-ro", "02-3700-3900", "https://royal.khs.go.kr",
                "https://english.visitseoul.net/p", "Line 3", List.of("https://api.visitseoul.net/1"),
                "long text", null, null, List.of("palace"), false, readJson(content)));
    }

    @Test
    void returnsNoInfoWhenStatusIsNotOk() throws Exception {
        OfficialInfoResponse response = OfficialInfoService.toResponse(
                readJson("""
                        {"status":"notFound","source":"서울 관광 (Seoul Tourism)","info":null}"""));

        assertThat(response.status()).isEqualTo("notFound");
        assertThat(response.info()).isNull();
    }

    // 누락·null 값은 null, images가 없으면 빈 목록
    @Test
    void leavesMissingFieldsEmpty() throws Exception {
        OfficialInfoResponse response = OfficialInfoService.toResponse(
                readJson("""
                        {"status":"ok","info":{"language":"ko","title":"경복궁","hours":null}}"""));

        assertThat(response.info().title()).isEqualTo("경복궁");
        assertThat(response.info().hours()).isNull();
        assertThat(response.info().usageFee()).isNull();
        assertThat(response.info().images()).isEmpty();
    }

    // 재단 주소가 아닌 이미지를 먼저 거른 뒤 전부 (최대 12장)
    @Test
    void keepsImagesFromTheFoundationHostOnly() throws Exception {
        OfficialInfoResponse response = OfficialInfoService.toResponse(
                readJson("""
                        {"status":"ok","info":{"images":[
                          "http://api.visitseoul.net/insecure",
                          "https://example.com/other",
                          "https://api.visitseoul.net.example.com/lookalike",
                          "https://api.visitseoul.net/1",
                          "https://api.visitseoul.net/2",
                          "/relative",
                          "https://api.visitseoul.net/3",
                          "https://api.visitseoul.net/4"]}}"""));

        assertThat(response.info().images()).containsExactly(
                "https://api.visitseoul.net/1", "https://api.visitseoul.net/2", "https://api.visitseoul.net/3",
                "https://api.visitseoul.net/4");
    }

    private void givenPlace(String placeJson) throws JsonProcessingException {
        when(visitSeoulMcpClient.fetchPlace(any(), any(), any())).thenReturn(Optional.of(readJson(placeJson)));
    }

    private void givenSearchFails() {
        when(visitSeoulMcpClient.fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any()))
                .thenReturn(Optional.empty());
    }

    private void verifySearchNeverCalled() {
        verify(visitSeoulMcpClient, never())
                .fetchOfficialInfo(any(), anyDouble(), anyDouble(), any(), any(), any());
    }

    private JsonNode readJson(String json) throws JsonProcessingException {
        return objectMapper.readTree(json);
    }

    
    @Nested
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
                visitSeoulMcpClient, mock(AnalysisResultStore.class), new OfficialInfoCache(), properties,
                new OfficialInfoLocalizer(mock(PlaceTextTranslator.class)));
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

    
    @Nested
    class OfficialInfoCacheTest {

    private static final Instant START = Instant.parse("2026-12-11T00:00:00Z");
    private static final OfficialInfoResponse RESPONSE = new OfficialInfoResponse("notFound", null);

    private final Clock clock = mock(Clock.class);

    @Test
    void keepsEntryForOneHour() {
        when(clock.instant()).thenReturn(START);
        OfficialInfoCache cache = new OfficialInfoCache(clock);
        cache.save("tour-1", "en", RESPONSE);

        when(clock.instant()).thenReturn(START.plus(Duration.ofMinutes(59)));
        assertThat(cache.find("tour-1", "en")).contains(RESPONSE);

        when(clock.instant()).thenReturn(START.plus(Duration.ofHours(1)));
        assertThat(cache.find("tour-1", "en")).isEmpty();
    }

    // 501번째가 들어오면 가장 오래 안 쓴 것을 버림
    @Test
    void holdsAtMostFiveHundredEntries() {
        when(clock.instant()).thenReturn(START);
        OfficialInfoCache cache = new OfficialInfoCache(clock);
        for (int number = 1; number <= 500; number++) {
            cache.save("tour-" + number, "en", RESPONSE);
        }
        cache.find("tour-1", "en");

        cache.save("tour-501", "en", RESPONSE);

        assertThat(cache.find("tour-1", "en")).isPresent();
        assertThat(cache.find("tour-2", "en")).isEmpty();
        assertThat(cache.find("tour-501", "en")).isPresent();
    }
}
}
