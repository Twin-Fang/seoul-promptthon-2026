package kr.twinfang.seoulit.citydata;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.citydata.RealtimeSourceDecider.RealtimeFetchPlan;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import org.junit.jupiter.api.Test;

class RealtimeAreaServiceFallbackTest {

    // city-areas.json의 "광화문·덕수궁", "익선동" 중심 좌표
    private static final double GWANGHWAMUN_LATITUDE = 37.5704;
    private static final double GWANGHWAMUN_LONGITUDE = 126.9769;
    private static final double IKSEON_LATITUDE = 37.5742;
    private static final double IKSEON_LONGITUDE = 126.9895;

    private final CityDataClient cityDataClient = mock(CityDataClient.class);
    private final RealtimeSourceDecider realtimeSourceDecider = new RealtimeSourceDecider();

    @Test
    void decidesFetchPlanByKeyAreaAndDemoSetting() {
        assertThat(realtimeSourceDecider.decideFetchPlan(true, "익선동", true)).isEqualTo(RealtimeFetchPlan.LIVE_WITH_KEY);
        assertThat(realtimeSourceDecider.decideFetchPlan(false, "광화문·덕수궁", true))
                .isEqualTo(RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY);
        assertThat(realtimeSourceDecider.decideFetchPlan(false, "익선동", true)).isEqualTo(RealtimeFetchPlan.DEMO);
        assertThat(realtimeSourceDecider.decideFetchPlan(false, "익선동", false)).isEqualTo(RealtimeFetchPlan.UNAVAILABLE);
    }

    @Test
    void fillsDemoValuesWithoutCallingCityDataWhenKeyIsMissing() {
        RealtimeAreaResult realtimeResult =
                createService(true).findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());

        assertThat(realtimeResult.realtime().dataSource()).isEqualTo(RealtimeDataSource.DEMO);
        assertThat(realtimeResult.realtime().areaName()).isEqualTo("익선동");
        verify(cityDataClient, never()).fetchAreaSnapshotWithSampleKey(any(), any());
    }

    @Test
    void fallsBackToDemoWhenLiveCallFailsAndRecordsIt() {
        when(cityDataClient.fetchAreaSnapshotWithSampleKey(eq("광화문·덕수궁"), any())).thenReturn(Optional.empty());
        CallTrace callTrace = new CallTrace();

        RealtimeAreaResult realtimeResult =
                createService(true).findRealtimeArea(GWANGHWAMUN_LATITUDE, GWANGHWAMUN_LONGITUDE, callTrace);

        assertThat(realtimeResult.realtime().dataSource()).isEqualTo(RealtimeDataSource.DEMO);
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S6)).hasSize(1);
    }

    @Test
    void returnsFetchFailedWhenLiveCallFailsAndDemoFillIsDisabled() {
        when(cityDataClient.fetchAreaSnapshotWithSampleKey(eq("광화문·덕수궁"), any())).thenReturn(Optional.empty());

        RealtimeAreaResult failedResult =
                createService(false).findRealtimeArea(GWANGHWAMUN_LATITUDE, GWANGHWAMUN_LONGITUDE, new CallTrace());
        RealtimeAreaResult keyMissingResult =
                createService(false).findRealtimeArea(IKSEON_LATITUDE, IKSEON_LONGITUDE, new CallTrace());

        assertThat(failedResult.unavailableReason()).isEqualTo(RealtimeUnavailableReason.FETCH_FAILED);
        assertThat(keyMissingResult.unavailableReason()).isEqualTo(RealtimeUnavailableReason.KEY_NOT_CONFIGURED);
    }

    @Test
    void usesLiveValuesWhenSampleKeyCallSucceeds() {
        RealtimeAreaSnapshot liveSnapshot = new DemoCongestionGenerator()
                .generateSnapshot("광화문·덕수궁", java.time.OffsetDateTime.parse("2026-11-25T15:00:00+09:00"));
        when(cityDataClient.fetchAreaSnapshotWithSampleKey(eq("광화문·덕수궁"), any()))
                .thenReturn(Optional.of(liveSnapshot));
        CallTrace callTrace = new CallTrace();

        RealtimeAreaResult realtimeResult =
                createService(true).findRealtimeArea(GWANGHWAMUN_LATITUDE, GWANGHWAMUN_LONGITUDE, callTrace);

        assertThat(realtimeResult.realtime().dataSource()).isEqualTo(RealtimeDataSource.LIVE);
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S6)).isEmpty();
    }

    private RealtimeAreaService createService(boolean isDemoFillEnabled) {
        when(cityDataClient.isConfigured()).thenReturn(false);
        return new RealtimeAreaService(
                new CityAreaCatalog(new ObjectMapper()), cityDataClient, new DemoCongestionGenerator(),
                realtimeSourceDecider, ExpansionPropertiesFixture.create(isDemoFillEnabled));
    }
}
