package kr.twinfang.seoulit.liveinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;

class LiveInfoServiceTest {

    private final VisitSeoulMcpClient client = mock(VisitSeoulMcpClient.class);
    private final LiveInfoService service = new LiveInfoService(client, mock(AnalysisResultStore.class), new LiveInfoCache());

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
}
