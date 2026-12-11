package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceQuery;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitRates;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

// 뜨는 지역 조회 검사: 사용 불가 처리, 데이터 서버에 묻는 장소, 응답 값
class OperatorAreaServiceTest {

    private static final VisitRates VISIT_RATES = new VisitRates(
            "지역 목록", "https://example.org/survey", 3000,
            List.of(new SurveyArea("홍대", 5.0, 37.55, 126.92)));

    private final PlaceMentionRepository placeMentionRepository = mock(PlaceMentionRepository.class);
    private final AnalysisRepository analysisRepository = mock(AnalysisRepository.class);
    private final OperatorPlaceCollector operatorPlaceCollector = mock(OperatorPlaceCollector.class);
    private final OperatorDataClient operatorDataClient = mock(OperatorDataClient.class);

    private final OperatorAreaService operatorAreaService = new OperatorAreaService(
            placeMentionRepository, analysisRepository, operatorPlaceCollector, operatorDataClient,
            new AreaTrendCalculator(), new OperatorProperties(3, 2.0));

    @Test
    void reportsUnavailableWithZeroValuesWhenVisitRatesAreMissing() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.empty());

        AreaResponse response = operatorAreaService.findAreas();

        assertUnavailable(response);
        verify(operatorDataClient, never()).findPlaceAreas(anyList());
    }

    @Test
    void reportsUnavailableWithZeroValuesWhenPlaceAreaToolIsMissing() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorPlaceCollector.collect(anyList())).thenReturn(List.of(createPlace("name:a", null)));
        when(operatorDataClient.findPlaceAreas(anyList())).thenReturn(Optional.empty());
        when(analysisRepository.countDistinctVideosSince(any())).thenReturn(50L);

        assertUnavailable(operatorAreaService.findAreas());
    }

    @Test
    @SuppressWarnings("unchecked")
    void asksAreaOfEveryPlaceAndSendsPlaceIdOnlyForDashedOfficialIds() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorPlaceCollector.collect(anyList())).thenReturn(List.of(
                createPlace("name:a", null),
                createPlace("official:tour-132183", "tour-132183"),
                createPlace("official:000123", "000123")));
        when(operatorDataClient.findPlaceAreas(anyList())).thenReturn(Optional.of(Map.of()));

        operatorAreaService.findAreas();

        ArgumentCaptor<List<PlaceQuery>> queries = ArgumentCaptor.forClass(List.class);
        verify(operatorDataClient).findPlaceAreas(queries.capture());
        assertThat(queries.getValue()).extracting(PlaceQuery::key)
                .containsExactly("name:a", "official:tour-132183", "official:000123");
        assertThat(queries.getValue()).extracting(PlaceQuery::placeId).containsExactly(null, "tour-132183", null);
    }

    @Test
    void buildsResponseFromSurveyAndAnswers() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorPlaceCollector.collect(anyList())).thenReturn(List.of(
                createPlace("name:a", null), createPlace("name:b", null)));
        when(operatorDataClient.findPlaceAreas(anyList())).thenReturn(Optional.of(Map.of(
                "name:a", new PlaceArea("ok", "홍대", "ai", null),
                "name:b", new PlaceArea("pending", null, null, null))));
        when(analysisRepository.countDistinctVideosSince(any())).thenReturn(10L);

        AreaResponse response = operatorAreaService.findAreas();

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.totalVideoCount()).isEqualTo(10);
        assertThat(response.minimumVideoCount()).isEqualTo(3);
        assertThat(response.risingMultiple()).isEqualTo(2.0);
        assertThat(response.pendingPlaceCount()).isEqualTo(1);
        assertThat(response.aiEstimatedPlaceCount()).isEqualTo(1);
        assertThat(response.areas()).singleElement().satisfies(area -> {
            assertThat(area.name()).isEqualTo("홍대");
            assertThat(area.latitude()).isEqualTo(37.55);
            assertThat(area.longitude()).isEqualTo(126.92);
            assertThat(area.videoCount()).isEqualTo(1);
            assertThat(area.weeklyVideoCounts()).hasSize(8);
            assertThat(area.recentVideoCount()).isEqualTo(1);
            assertThat(area.previousVideoCount()).isZero();
            assertThat(area.multiple()).isEqualTo(1.0);
            assertThat(area.isRising()).isFalse();
            assertThat(area.categoryVideoCounts()).containsEntry("attraction", 1);
            assertThat(area.places()).extracting(place -> place.placeKey()).containsExactly("name:a");
            assertThat(area.placeKeys()).containsExactly("name:a");
        });
        assertThat(response.outsideAreas()).isEmpty();
    }

    @Test
    void coversLastEightWeeksFromMondayStartOfDayInSeoul() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findPlaceAreas(anyList())).thenReturn(Optional.of(Map.of()));

        operatorAreaService.findAreas();

        LocalDate periodStart = AreaTrendCalculator.findPeriodStart(LocalDate.now(SeoulTime.ZONE_ID));
        verify(placeMentionRepository).findCompletedMentionsSince(SeoulTime.toStartOfDayInstant(periodStart));
        verify(analysisRepository).countDistinctVideosSince(SeoulTime.toStartOfDayInstant(periodStart));
    }

    private void assertUnavailable(AreaResponse response) {
        assertThat(response.isAvailable()).isFalse();
        assertThat(response.totalVideoCount()).isZero();
        assertThat(response.minimumVideoCount()).isZero();
        assertThat(response.risingMultiple()).isZero();
        assertThat(response.pendingPlaceCount()).isZero();
        assertThat(response.aiEstimatedPlaceCount()).isZero();
        assertThat(response.areas()).isEmpty();
        assertThat(response.outsideAreas()).isEmpty();
    }

    private OperatorPlace createPlace(String placeKey, String officialContentId) {
        return new OperatorPlace(
                placeKey, placeKey, List.of(placeKey), "attraction", null, "근거", officialContentId,
                0L, 1, Map.of("en", 1), Set.of((long) placeKey.hashCode()),
                List.of(new OperatorVideo(
                        (long) placeKey.hashCode(), "title", "url", "channel", 100L, "en",
                        LocalDate.now(SeoulTime.ZONE_ID), "근거")));
    }
}
