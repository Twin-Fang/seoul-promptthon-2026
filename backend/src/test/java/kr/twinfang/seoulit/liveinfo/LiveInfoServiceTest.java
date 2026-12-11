package kr.twinfang.seoulit.liveinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;

class LiveInfoServiceTest {

    private final VisitSeoulMcpClient client = mock(VisitSeoulMcpClient.class);
    private final LiveInfoService service = new LiveInfoService(client, mock(AnalysisResultStore.class));

    @Test
    void answersUnavailableWhenDataServerFails() {
        when(client.fetchCityNow(anyDouble(), anyDouble(), any())).thenReturn(Optional.empty());

        assertThat(service.findCityNow(37.57, 126.99).path("status").asText()).isEqualTo("unavailable");
    }

    @Test
    void rejectsCoordinatesOutOfRange() {
        assertThatThrownBy(() -> service.findTransit(137.0, 126.99)).isInstanceOf(SeoulitException.class);
    }
}
