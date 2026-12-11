package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.operator.OperatorDataTypes.UpdatePage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import org.junit.jupiter.api.Test;

// 비짓서울 새 소식 조회 검사: 쪽 크기 20, 도구가 없으면 사용 불가와 빈 목록
class OperatorUpdateServiceTest {

    private final OperatorDataClient operatorDataClient = mock(OperatorDataClient.class);
    private final OperatorUpdateService operatorUpdateService = new OperatorUpdateService(operatorDataClient);

    @Test
    void passesDataServerPageThrough() {
        VisitSeoulUpdate update =
                new VisitSeoulUpdate("1001", "PUBLISH", "2026-12-01T09:30:00+09:00", "감꽃당", "https://example.com/a");
        when(operatorDataClient.listVisitSeoulUpdates(2, 20))
                .thenReturn(Optional.of(new UpdatePage(2, 20, true, 45, List.of(update))));

        UpdateResponse response = operatorUpdateService.findUpdates(2);

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.page()).isEqualTo(2);
        assertThat(response.pageSize()).isEqualTo(20);
        assertThat(response.hasNext()).isTrue();
        assertThat(response.totalCount()).isEqualTo(45);
        assertThat(response.updates()).containsExactly(update);
    }

    @Test
    void reportsUnavailableWithEmptyListWhenToolIsMissing() {
        when(operatorDataClient.listVisitSeoulUpdates(1, 20)).thenReturn(Optional.empty());

        UpdateResponse response = operatorUpdateService.findUpdates(1);

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.page()).isEqualTo(1);
        assertThat(response.pageSize()).isEqualTo(20);
        assertThat(response.hasNext()).isFalse();
        assertThat(response.totalCount()).isZero();
        assertThat(response.updates()).isEmpty();
    }
}
