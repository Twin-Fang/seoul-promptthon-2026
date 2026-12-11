package kr.twinfang.seoulit.seoulcard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atMost;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.seoulcard.SeoulCardProperties.CardName;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class SeoulCardServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-11T16:00:00Z");
    private static final CardName FIRST_EVENT = new CardName("행사하나", "Event One");
    private static final CardName SECOND_EVENT = new CardName("행사둘", "Event Two");
    private static final CardName ATTRACTION = new CardName("명소", "Attraction");
    private static final SeoulCardProperties PROPERTIES =
            new SeoulCardProperties(List.of(FIRST_EVENT, SECOND_EVENT), List.of(ATTRACTION));

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final AnalysisResultStore analysisResultStore = mock(AnalysisResultStore.class);
    private final MutableClock clock = new MutableClock(NOW);
    private final SeoulCardService seoulCardService =
            new SeoulCardService(visitSeoulMcpClient, analysisResultStore, PROPERTIES, clock);

    @Test
    void returnsEventsBeforeAttractionsInConfiguredOrder() throws JsonProcessingException {
        answerSearchesFor(Set.of());

        List<SeoulCard> cards = seoulCardService.findCards("ko");

        assertThat(cards).extracting(SeoulCard::type, SeoulCard::name).containsExactly(
                tuple(SeoulCardType.EVENT, "행사하나"),
                tuple(SeoulCardType.EVENT, "행사둘"),
                tuple(SeoulCardType.ATTRACTION, "명소"));
    }

    @Test
    void queriesEventsForTodayInSeoulTimeAlwaysInKorean() throws JsonProcessingException {
        answerSearchesFor(Set.of());

        // 서울 시각으로는 2026-12-12 01:00
        seoulCardService.findCards("en");

        verify(visitSeoulMcpClient).searchPlacesByName(
                eq("행사하나"), eq(List.of("event")), eq(LocalDate.of(2026, 12, 12)), eq("ko"), any(CallTrace.class));
        verify(visitSeoulMcpClient).searchPlacesByName(
                eq("행사둘"), eq(List.of("event")), eq(LocalDate.of(2026, 12, 12)), eq("ko"), any(CallTrace.class));
        verify(visitSeoulMcpClient).searchPlacesByName(
                eq("Attraction"), eq(List.of("attraction")), eq(null), eq("en"), any(CallTrace.class));
    }

    @Test
    void looksUpAttractionsInEnglishForEveryLanguageExceptKorean() throws JsonProcessingException {
        answerSearchesFor(Set.of());

        // 번역된 제목에는 영어 이름이 없으므로 일본어·러시아어 사용자도 영어판으로 찾아 카드가 나옴
        assertThat(seoulCardService.findCards("ja")).extracting(SeoulCard::name)
                .containsExactly("Event One", "Event Two", "Attraction");
        assertThat(seoulCardService.findCards("ru")).extracting(SeoulCard::name)
                .containsExactly("Event One", "Event Two", "Attraction");

        verify(visitSeoulMcpClient, times(1)).searchPlacesByName(
                eq("Attraction"), eq(List.of("attraction")), eq(null), eq("en"), any(CallTrace.class));
        verify(visitSeoulMcpClient, never()).searchPlacesByName(
                anyString(), anyList(), any(), eq("ja"), any(CallTrace.class));
        verify(visitSeoulMcpClient, never()).searchPlacesByName(
                anyString(), anyList(), any(), eq("ru"), any(CallTrace.class));
    }

    @Test
    void showsConfiguredNamesInRequestedLanguage() throws JsonProcessingException {
        answerSearchesFor(Set.of());

        assertThat(seoulCardService.findCards("ko")).extracting(SeoulCard::name)
                .containsExactly("행사하나", "행사둘", "명소");
        assertThat(seoulCardService.findCards("en")).extracting(SeoulCard::name)
                .containsExactly("Event One", "Event Two", "Attraction");
    }

    @Test
    void skipsNamesWithoutMatch() throws JsonProcessingException {
        when(visitSeoulMcpClient.searchPlacesByName(anyString(), anyList(), any(), anyString(), any()))
                .thenAnswer(invocation -> {
                    String searchName = invocation.getArgument(0);
                    String title = "행사하나".equals(searchName) ? "전혀 다른 행사" : searchName;
                    return Optional.of(searchResultWithTitle(title));
                });

        List<SeoulCard> cards = seoulCardService.findCards("ko");

        assertThat(cards).extracting(SeoulCard::name).containsExactly("행사둘", "명소");
    }

    @Test
    void cachesFullSuccessPerLanguageForOneHour() throws JsonProcessingException {
        answerSearchesFor(Set.of());

        seoulCardService.findCards("en");
        seoulCardService.findCards("en");
        verify(visitSeoulMcpClient, times(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
        verify(analysisResultStore, times(1)).saveCallsWithoutAnalysis(any());

        clock.advance(Duration.ofMinutes(59));
        seoulCardService.findCards("en");
        verify(visitSeoulMcpClient, times(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
        verify(analysisResultStore, times(1)).saveCallsWithoutAnalysis(any());

        clock.advance(Duration.ofMinutes(2));
        seoulCardService.findCards("en");
        verify(visitSeoulMcpClient, times(6)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
        verify(analysisResultStore, times(2)).saveCallsWithoutAnalysis(any());

        // 언어마다 따로 보관
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(9)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
    }

    @Test
    void cachesPartialFailureForFiveMinutes() throws JsonProcessingException {
        answerSearchesFor(Set.of("행사둘"));

        List<SeoulCard> cards = seoulCardService.findCards("ko");
        assertThat(cards).extracting(SeoulCard::name).containsExactly("행사하나", "명소");

        clock.advance(Duration.ofMinutes(4));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());

        clock.advance(Duration.ofMinutes(2));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(6)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
    }

    @Test
    void treatsUnexpectedExceptionInOneLookupAsFailedLookup() throws JsonProcessingException {
        when(visitSeoulMcpClient.searchPlacesByName(anyString(), anyList(), any(), anyString(), any()))
                .thenAnswer(invocation -> {
                    String searchName = invocation.getArgument(0);
                    if ("행사둘".equals(searchName)) {
                        throw new IllegalStateException("unexpected");
                    }
                    return Optional.of(searchResultWithTitle(searchName));
                });

        List<SeoulCard> cards = seoulCardService.findCards("ko");
        assertThat(cards).extracting(SeoulCard::name).containsExactly("행사하나", "명소");

        // 일부 조회 실패와 같이 5분만 보관
        clock.advance(Duration.ofMinutes(4));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());

        clock.advance(Duration.ofMinutes(2));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(6)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
    }

    @Test
    void cachesEmptyOrAllFailedOnlyThirtySeconds() throws JsonProcessingException {
        // 전부 실패
        answerSearchesFor(Set.of("행사하나", "행사둘", "명소"));
        assertThat(seoulCardService.findCards("ko")).isEmpty();
        clock.advance(Duration.ofSeconds(29));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
        clock.advance(Duration.ofSeconds(2));
        seoulCardService.findCards("ko");
        verify(visitSeoulMcpClient, times(6)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());

        // 전부 무관한 결과 (영어 화면은 따로 보관)
        when(visitSeoulMcpClient.searchPlacesByName(anyString(), anyList(), any(), eq("en"), any()))
                .thenReturn(Optional.of(searchResultWithTitle("전혀 다른 곳")));
        assertThat(seoulCardService.findCards("en")).isEmpty();
        clock.advance(Duration.ofSeconds(29));
        seoulCardService.findCards("en");
        verify(visitSeoulMcpClient, times(9)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
        clock.advance(Duration.ofSeconds(2));
        seoulCardService.findCards("en");
        verify(visitSeoulMcpClient, times(12)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
    }

    @Test
    void concurrentRequestsShareOneLookup() throws Exception {
        when(visitSeoulMcpClient.searchPlacesByName(anyString(), anyList(), any(), anyString(), any()))
                .thenAnswer(invocation -> {
                    Thread.sleep(300);
                    return Optional.of(searchResultWithTitle(invocation.getArgument(0)));
                });
        CountDownLatch startSignal = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
            List<Future<List<SeoulCard>>> futures = List.of(
                    executor.submit(() -> findCardsAfter(startSignal)),
                    executor.submit(() -> findCardsAfter(startSignal)));
            startSignal.countDown();
            for (Future<List<SeoulCard>> future : futures) {
                assertThat(future.get()).hasSize(3);
            }
        }

        verify(visitSeoulMcpClient, atMost(3)).searchPlacesByName(anyString(), anyList(), any(), anyString(), any());
    }

    private List<SeoulCard> findCardsAfter(CountDownLatch startSignal) throws InterruptedException {
        startSignal.await();
        return seoulCardService.findCards("en");
    }

    // 검색 이름마다 같은 제목의 결과 1건으로 답함, failingNames는 조회 실패(빈 값)
    private void answerSearchesFor(Set<String> failingNames) throws JsonProcessingException {
        when(visitSeoulMcpClient.searchPlacesByName(anyString(), anyList(), any(), anyString(), any()))
                .thenAnswer(invocation -> {
                    String searchName = invocation.getArgument(0);
                    return failingNames.contains(searchName)
                            ? Optional.<JsonNode>empty()
                            : Optional.of(searchResultWithTitle(searchName));
                });
    }

    private JsonNode searchResultWithTitle(String title) throws JsonProcessingException {
        return objectMapper.readTree("{\"items\":[{\"title\":\"" + title + "\"}]}");
    }

    private static final class MutableClock extends Clock {
        private volatile Instant instant;

        private MutableClock(Instant instant) {
            this.instant = instant;
        }

        private void advance(Duration duration) {
            instant = instant.plus(duration);
        }

        @Override
        public Instant instant() {
            return instant;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    
    @Nested
    class SeoulCardMatcherTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void picksExactTitleOverLongerTitles() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles("경복궁 건청궁", "경복궁");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "경복궁");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("경복궁");
    }

    @Test
    void picksShortestTitleContainingNameWhenNoExactTitle() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles(
                "[서울시] 2026 서울라이트 광화문 [윤슬 : 시간의 수면]", "2026 서울라이트 광화문");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "서울라이트 광화문");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("2026 서울라이트 광화문");
    }

    @Test
    void ignoresUnrelatedResults() throws JsonProcessingException {
        JsonNode searchResult = searchResultWithTitles("서울, 소원을 남겨봐 [Seoul XR Festival]", "서울달(SEOULDAL)");

        Optional<JsonNode> match = SeoulCardMatcher.pickMatch(searchResult, "서울달");

        assertThat(match).isPresent();
        assertThat(match.get().path("title").asText()).isEqualTo("서울달(SEOULDAL)");
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("서울, 소원을 남겨봐", "다른 행사"), "서울달")).isEmpty();
    }

    @Test
    void matchesIgnoringSpacesAndCase() throws JsonProcessingException {
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("서울 달"), "서울달")).isPresent();
        assertThat(SeoulCardMatcher.pickMatch(searchResultWithTitles("N Seoul Tower"), "n seoul tower")).isPresent();
    }

    @Test
    void convertsItemToCardWithDisplayNameAndSecureImage() throws JsonProcessingException {
        JsonNode item = objectMapper.readTree("""
                {"title":"2026 서울빛초롱축제","venue":"청계천 일대",
                 "period":{"startsOn":"2026-12-11","endsOn":"2027-01-31"},
                 "imageUrl":"http://culture.seoul.go.kr/a.jpg","summary":null,
                 "homepage":"https://culture.seoul.go.kr/event/1"}""");

        SeoulCard card = SeoulCardMatcher.toCard(item, SeoulCardType.EVENT, "서울빛초롱축제");

        assertThat(card).isEqualTo(new SeoulCard(
                SeoulCardType.EVENT, "서울빛초롱축제", "2026-12-11", "2027-01-31", "청계천 일대", null,
                "https://culture.seoul.go.kr/a.jpg", "https://culture.seoul.go.kr/event/1"));
    }

    @Test
    void convertsAttractionWithoutPeriod() throws JsonProcessingException {
        JsonNode item = objectMapper.readTree("""
                {"title":"경복궁","address":"서울 종로구 사직로 161","summary":"조선의 법궁"}""");

        SeoulCard card = SeoulCardMatcher.toCard(item, SeoulCardType.ATTRACTION, "경복궁");

        assertThat(card).isEqualTo(new SeoulCard(
                SeoulCardType.ATTRACTION, "경복궁", null, null, "서울 종로구 사직로 161", "조선의 법궁", null, null));
    }

    @Test
    void keepsOnlyHttpWebsiteUrl() throws JsonProcessingException {
        JsonNode unsafeItem = objectMapper.readTree("""
                {"title":"행사","homepage":"javascript:alert(1)"}""");
        JsonNode plainItem = objectMapper.readTree("""
                {"title":"행사","url":"http://example.org/e"}""");

        assertThat(SeoulCardMatcher.toCard(unsafeItem, SeoulCardType.EVENT, "행사").websiteUrl()).isNull();
        assertThat(SeoulCardMatcher.toCard(plainItem, SeoulCardType.EVENT, "행사").websiteUrl())
                .isEqualTo("http://example.org/e");
    }

    private JsonNode searchResultWithTitles(String... titles) throws JsonProcessingException {
        String items = Arrays.stream(titles)
                .map(title -> "{\"title\":\"" + title + "\"}")
                .collect(Collectors.joining(","));
        return objectMapper.readTree("{\"items\":[" + items + "]}");
    }
}

    
    @Nested
    class SeoulCardPropertiesTest {

    @Test
    void treatsNullListsAsEmpty() {
        SeoulCardProperties properties = new SeoulCardProperties(null, null);

        assertThat(properties.events()).isEmpty();
        assertThat(properties.attractions()).isEmpty();
    }

    @Test
    void stripsNamesAndFallsBackToKoreanNameWhenEnglishNameIsBlank() {
        SeoulCardProperties properties = new SeoulCardProperties(
                List.of(new SeoulCardProperties.CardName("  서울달 ", " Seoul Moon "),
                        new SeoulCardProperties.CardName("광화문마켓", " ")),
                null);

        assertThat(properties.events()).containsExactly(
                new SeoulCardProperties.CardName("서울달", "Seoul Moon"),
                new SeoulCardProperties.CardName("광화문마켓", "광화문마켓"));
    }

    @Test
    void dropsEntriesWithBlankName() {
        SeoulCardProperties properties = new SeoulCardProperties(
                List.of(new SeoulCardProperties.CardName(null, "Seoul Moon"),
                        new SeoulCardProperties.CardName("  ", null),
                        new SeoulCardProperties.CardName("광화문마켓", null)),
                List.of(new SeoulCardProperties.CardName("", "Empty")));

        assertThat(properties.events()).containsExactly(
                new SeoulCardProperties.CardName("광화문마켓", "광화문마켓"));
        assertThat(properties.attractions()).isEmpty();
    }
}
}
