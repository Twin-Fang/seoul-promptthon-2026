package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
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
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceQuery;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

// 할 일 조회 검사: 기간, 데이터 서버에 묻는 장소
class OperatorTodoServiceTest {

    private final PlaceMentionRepository placeMentionRepository = mock(PlaceMentionRepository.class);
    private final AnalysisRepository analysisRepository = mock(AnalysisRepository.class);
    private final OperatorPlaceCollector operatorPlaceCollector = mock(OperatorPlaceCollector.class);
    private final OperatorDataClient operatorDataClient = mock(OperatorDataClient.class);

    private final OperatorTodoService operatorTodoService = new OperatorTodoService(
            placeMentionRepository, analysisRepository, operatorPlaceCollector, operatorDataClient,
            new TodoListBuilder());

    @Test
    @SuppressWarnings("unchecked")
    void asksExistenceOnlyForPlacesWithoutOfficialContentThatWereNotFound() {
        when(operatorPlaceCollector.collect(anyList())).thenReturn(List.of(
                createPlace("name:found", null),
                createPlace("name:missing", null),
                createPlace("official:000123", "000123")));
        when(operatorDataClient.checkVisitSeoul(anyList())).thenReturn(Optional.of(Map.of(
                "name:found", new VisitSeoulCheck(true, null, List.of(), null, false),
                "name:missing", new VisitSeoulCheck(false, null, List.of(), null, false),
                "official:000123", new VisitSeoulCheck(false, null, List.of(), null, false))));

        operatorTodoService.findTodos();

        ArgumentCaptor<List<PlaceQuery>> existenceQueries = ArgumentCaptor.forClass(List.class);
        verify(operatorDataClient).checkExistence(existenceQueries.capture());
        assertThat(existenceQueries.getValue()).extracting(PlaceQuery::key).containsExactly("name:missing");
    }

    @Test
    void coversLastThreeMonthsFromStartOfDayInSeoul() {
        when(analysisRepository.countDistinctVideosSince(any())).thenReturn(7L);

        TodoResponse response = operatorTodoService.findTodos();

        assertThat(response.periodEnd()).isEqualTo(LocalDate.now(SeoulTime.ZONE_ID));
        assertThat(response.periodStart()).isEqualTo(response.periodEnd().minusMonths(3));
        assertThat(response.totalVideoCount()).isEqualTo(7);
        verify(placeMentionRepository)
                .findCompletedMentionsSince(SeoulTime.toStartOfDayInstant(response.periodStart()));
        verify(analysisRepository)
                .countDistinctVideosSince(SeoulTime.toStartOfDayInstant(response.periodStart()));
    }

    private OperatorPlace createPlace(String placeKey, String officialContentId) {
        return new OperatorPlace(
                placeKey, placeKey, List.of(placeKey), "attraction", null, "근거", officialContentId,
                0L, 1, Map.of("en", 1), Set.of(1L), List.of());
    }
}
