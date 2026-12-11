package kr.twinfang.seoulit.citydata;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.RealtimeSourceDecider.RealtimeFetchPlan;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.junit.jupiter.api.Test;

class RealtimeAreaServiceFallbackTest {

    // city-areas.json의 "광화문·덕수궁", "익선동" 중심 좌표
    private static final double GWANGHWAMUN_LATITUDE = 37.5704;
    private static final double GWANGHWAMUN_LONGITUDE = 126.9769;
    private static final double IKSEON_LATITUDE = 37.5742;
    private static final double IKSEON_LONGITUDE = 126.9895;
    // 데이터 서버 get_city_now 응답 (줄임)
    private static final String CITY_NOW_OK = """
            {"status": "ok", "areaName": "익선동", "distanceMeters": 120,
             "crowd": {"level": "여유", "message": "한산해요", "measuredAt": "2026-12-11 21:00",
                       "forecasts": [{"time": "2026-12-11 22:00", "level": "보통"}]},
             "weather": {"temperature": "3.9", "precipitationMessage": "비 소식이 없어요."}}
            """;
    // 측정 지역 700m 밖: 대기질만 옴
    private static final String CITY_NOW_OUTSIDE_AREA = """
            {"status": "ok", "areaName": null, "crowd": null, "weather": null, "air": {"grade": "좋음"}}
            """;

    private final CityDataClient cityDataClient = mock(CityDataClient.class);
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final RealtimeSourceDecider realtimeSourceDecider = new RealtimeSourceDecider();

    @Test
    void decidesFetchPlanByKeyAndArea() {
        assertThat(realtimeSourceDecider.decideFetchPlan(true, "익선동")).isEqualTo(RealtimeFetchPlan.LIVE_WITH_KEY);
        assertThat(realtimeSourceDecider.decideFetchPlan(false, "광화문·덕수궁"))
                .isEqualTo(RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY);
        assertThat(realtimeSourceDecider.decideFetchPlan(false, "익선동")).isEqualTo(RealtimeFetchPlan.DATA_SERVER);
    }

    @Test
    void readsLiveValuesFromDataServerWhenKeyIsMissing() {
        answerCityNow(CITY_NOW_OK);

        RealtimeAreaInfo realtime =
                createService().findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace()).realtime();

        assertThat(realtime.dataSource()).isEqualTo(RealtimeDataSource.LIVE);
        assertThat(realtime.areaName()).isEqualTo("익선동");
        assertThat(realtime.congestionLevel()).isEqualTo("여유");
        assertThat(realtime.measuredAt()).isEqualTo(OffsetDateTime.parse("2026-12-11T21:00:00+09:00"));
        assertThat(realtime.temperatureCelsius()).isEqualTo(3.9);
        assertThat(realtime.forecasts())
                .containsExactly(new CongestionForecast(OffsetDateTime.parse("2026-12-11T22:00:00+09:00"), "보통"));
        verify(cityDataClient, never()).fetchAreaSnapshotWithSampleKey(any(), any());
    }

    @Test
    void hasNoValueInsteadOfSampleWhenDataServerCannotAnswer() {
        when(visitSeoulMcpClient.fetchCityNow(anyDouble(), anyDouble(), any())).thenReturn(Optional.empty());
        RealtimeAreaResult callFailed =
                createService().findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());
        answerCityNow("{\"status\": \"unavailable\"}");
        RealtimeAreaResult unavailable =
                createService().findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());

        assertThat(callFailed.realtime()).isNull();
        assertThat(callFailed.unavailableReason()).isEqualTo(RealtimeUnavailableReason.FETCH_FAILED);
        assertThat(unavailable.unavailableReason()).isEqualTo(RealtimeUnavailableReason.FETCH_FAILED);
    }

    @Test
    void reportsOutOfCoverageWhenThereIsNoCrowdValue() {
        answerCityNow(CITY_NOW_OUTSIDE_AREA);
        RealtimeAreaService service = createService();

        RealtimeAreaResult first = service.findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());
        RealtimeAreaResult second = service.findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());

        assertThat(first.unavailableReason()).isEqualTo(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        assertThat(second).isEqualTo(first);
        verify(visitSeoulMcpClient, times(1)).fetchCityNow(anyDouble(), anyDouble(), any());
    }

    @Test
    void usesLiveValuesWhenSampleKeyCallSucceeds() {
        RealtimeAreaSnapshot liveSnapshot = new RealtimeAreaSnapshot(
                "보통", null, OffsetDateTime.parse("2026-11-25T15:00:00+09:00"), 5.0, null, List.of());
        when(cityDataClient.fetchAreaSnapshotWithSampleKey(eq("광화문·덕수궁"), any()))
                .thenReturn(Optional.of(liveSnapshot));

        RealtimeAreaResult realtimeResult =
                createService().findRealtimeArea(GWANGHWAMUN_LATITUDE, GWANGHWAMUN_LONGITUDE, new CallTrace());

        assertThat(realtimeResult.realtime().dataSource()).isEqualTo(RealtimeDataSource.LIVE);
        verify(visitSeoulMcpClient, never()).fetchCityNow(anyDouble(), anyDouble(), any());
    }

    @Test
    void asksDataServerWhenSampleKeyCallFails() {
        when(cityDataClient.fetchAreaSnapshotWithSampleKey(eq("광화문·덕수궁"), any())).thenReturn(Optional.empty());
        answerCityNow(CITY_NOW_OK);

        RealtimeAreaResult realtimeResult =
                createService().findRealtimeArea(GWANGHWAMUN_LATITUDE, GWANGHWAMUN_LONGITUDE, new CallTrace());

        assertThat(realtimeResult.realtime().congestionLevel()).isEqualTo("여유");
    }

    // 분석 중 같은 지점 장소들이 동시에 조회해도 get_city_now는 1건
    @Test
    void callsCityNowOnceForConcurrentRequestsOfSamePoint() throws Exception {
        java.util.concurrent.CountDownLatch release = new java.util.concurrent.CountDownLatch(1);
        when(visitSeoulMcpClient.fetchCityNow(anyDouble(), anyDouble(), any())).thenAnswer(invocation -> {
            release.await(5, java.util.concurrent.TimeUnit.SECONDS);
            return Optional.of(new ObjectMapper().readTree(CITY_NOW_OK));
        });
        RealtimeAreaService service = createService();
        java.util.concurrent.ExecutorService executor = java.util.concurrent.Executors.newFixedThreadPool(6);
        try {
            var futures = java.util.stream.IntStream.range(0, 6)
                    .mapToObj(requestNumber -> executor.submit(
                            () -> service.findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace())))
                    .toList();
            Thread.sleep(300);
            release.countDown();
            for (var future : futures) {
                assertThat(future.get().realtime().congestionLevel()).isEqualTo("여유");
            }
        } finally {
            executor.shutdown();
        }

        verify(visitSeoulMcpClient, times(1)).fetchCityNow(anyDouble(), anyDouble(), any());
    }

    private void answerCityNow(String responseJson) {
        try {
            JsonNode content = new ObjectMapper().readTree(responseJson);
            when(visitSeoulMcpClient.fetchCityNow(anyDouble(), anyDouble(), any())).thenReturn(Optional.of(content));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private RealtimeAreaService createService() {
        when(cityDataClient.isConfigured()).thenReturn(false);
        return new RealtimeAreaService(
                new CityAreaCatalog(new ObjectMapper()), cityDataClient, realtimeSourceDecider, visitSeoulMcpClient);
    }
}
