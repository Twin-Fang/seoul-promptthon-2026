package kr.twinfang.seoulit.liveinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;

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
