package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Festival;
import kr.twinfang.seoulit.operator.OperatorDataTypes.FestivalPage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitRates;
import kr.twinfang.seoulit.operator.OperatorResponses.FestivalResponse;
import org.junit.jupiter.api.Test;

// 운영자 축제 조회 검사: 지역 선택, 위치 없는 전체 조회 불가, 입력 검사, 사용 불가 처리
class OperatorFestivalTest {

    private static final VisitRates VISIT_RATES = new VisitRates(
            "2025 서울관광 실태조사", "https://example.org/survey", 3000,
            List.of(new SurveyArea("홍대", 5.0, 37.56, 126.92), new SurveyArea("성수", 4.0, 37.54, 127.05)));
    private static final Festival FESTIVAL = new Festival(
            "visitSeoul", "F1", "빛초롱축제", "2026-12-01", "2027-01-01", 120, "https://example.com", null);

    private final OperatorDataClient operatorDataClient = mock(OperatorDataClient.class);
    private final OperatorFestivalService operatorFestivalService = new OperatorFestivalService(operatorDataClient);

    @Test
    void asksForAreaWhenFullListIsNotSupported() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(null, null, null, 1)).thenReturn(Optional.empty());

        FestivalResponse response = operatorFestivalService.findFestivals(null, null, 1);

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.requiresArea()).isTrue();
        assertThat(response.areaNames()).containsExactly("홍대", "성수");
        assertThat(response.festivals()).isEmpty();
    }

    @Test
    void usesAreaCoordinatesWhenAreaIsChosen() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(37.56, 126.92, "visitSeoul", 2))
                .thenReturn(Optional.of(new FestivalPage("ok", 2, 20, true, 45, List.of(FESTIVAL))));

        FestivalResponse response = operatorFestivalService.findFestivals("홍대", "visitSeoul", 2);

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.requiresArea()).isFalse();
        assertThat(response.page()).isEqualTo(2);
        assertThat(response.hasNext()).isTrue();
        assertThat(response.totalCount()).isEqualTo(45);
        assertThat(response.festivals()).containsExactly(FESTIVAL);
    }

    @Test
    void passesFullListThroughWhenDataServerSupportsIt() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(null, null, null, 1))
                .thenReturn(Optional.of(new FestivalPage("ok", 1, 20, false, null, List.of(FESTIVAL))));

        FestivalResponse response = operatorFestivalService.findFestivals(null, null, 1);

        assertThat(response.requiresArea()).isFalse();
        assertThat(response.totalCount()).isNull();
        assertThat(response.festivals()).containsExactly(FESTIVAL);
    }

    @Test
    void passesEmptyListThroughEvenWhenStatusIsOk() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(37.54, 127.05, null, 1))
                .thenReturn(Optional.of(new FestivalPage("ok", 1, 20, false, 0, List.of())));

        FestivalResponse response = operatorFestivalService.findFestivals("성수", null, 1);

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.festivals()).isEmpty();
    }

    @Test
    void rejectsUnknownAreaName() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));

        assertThatThrownBy(() -> operatorFestivalService.findFestivals("없는동네", null, 1))
                .isInstanceOfSatisfying(SeoulitException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
        verify(operatorDataClient, never()).findFestivals(any(), any(), any(), anyInt());
    }

    @Test
    void reportsUnavailableWhenToolIsMissingForChosenArea() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(37.56, 126.92, null, 1)).thenReturn(Optional.empty());

        FestivalResponse response = operatorFestivalService.findFestivals("홍대", null, 1);

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.requiresArea()).isFalse();
        assertThat(response.festivals()).isEmpty();
    }

    @Test
    void reportsUnavailableWhenDataServerStatusIsUnavailable() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.of(VISIT_RATES));
        when(operatorDataClient.findFestivals(37.56, 126.92, null, 1))
                .thenReturn(Optional.of(new FestivalPage("unavailable", 1, 20, false, null, List.of())));

        assertThat(operatorFestivalService.findFestivals("홍대", null, 1).isAvailable()).isFalse();
    }

    @Test
    void reportsUnavailableWhenSurveyAreasAreMissing() {
        when(operatorDataClient.fetchVisitRates()).thenReturn(Optional.empty());
        when(operatorDataClient.findFestivals(null, null, null, 1)).thenReturn(Optional.empty());

        FestivalResponse response = operatorFestivalService.findFestivals(null, null, 1);

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.areaNames()).isEmpty();
    }

    @Test
    void rejectsSourceOutsideAllowList() {
        assertThatThrownBy(() -> operatorFestivalService.findFestivals(null, "unknownSource", 1))
                .isInstanceOfSatisfying(SeoulitException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
        verify(operatorDataClient, never()).findFestivals(any(), any(), any(), anyInt());
    }

    @Test
    void rejectsPageBelowOne() {
        assertThatThrownBy(() -> operatorFestivalService.findFestivals(null, null, 0))
                .isInstanceOfSatisfying(SeoulitException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT));
    }
}
