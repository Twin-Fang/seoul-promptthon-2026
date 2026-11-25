package kr.twinfang.seoulit.citydata;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.citydata.RealtimeSourceDecider.RealtimeFetchPlan;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * S6 실시간 혼잡: 가장 가까운 지역 찾기 > 1km 안이면 채움 규칙대로 실제 호출 또는 예시 값 > 지역별 5분 메모리 캐시
 * 채움 규칙 3개: 키 있음 LIVE, 키 없고 "광화문·덕수궁"이면 샘플 키 LIVE, 그 외 DEMO (실제 호출 실패 시에도 DEMO)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RealtimeAreaService {

    // 이 거리 안의 지역만 그 장소의 혼잡 정보로 인정
    public static final int MAXIMUM_AREA_DISTANCE_METERS = 1000;
    private static final Duration CACHE_DURATION = Duration.ofMinutes(5);

    private final CityAreaCatalog cityAreaCatalog;
    private final CityDataClient cityDataClient;
    private final DemoCongestionGenerator demoCongestionGenerator;
    private final RealtimeSourceDecider realtimeSourceDecider;
    private final SeoulitExpansionProperties expansionProperties;
    private final Map<String, CachedSnapshot> cachedSnapshotByAreaName = new ConcurrentHashMap<>();

    /**
     * 좌표 1곳의 실시간 정보 (좌표가 없거나 1km 밖이면 OUT_OF_COVERAGE)
     */
    public RealtimeAreaResult findRealtimeArea(Double latitude, Double longitude, CallTrace callTrace) {
        if (latitude == null || longitude == null) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        }
        Optional<NearestCityArea> nearestCityArea = cityAreaCatalog.findNearestArea(latitude, longitude);
        if (nearestCityArea.isEmpty() || nearestCityArea.get().distanceMeters() > MAXIMUM_AREA_DISTANCE_METERS) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        }
        String areaName = nearestCityArea.get().cityArea().areaName();
        boolean isDemoFillEnabled = expansionProperties.citydata().isDemoFillEnabled();
        RealtimeFetchPlan fetchPlan =
                realtimeSourceDecider.decideFetchPlan(cityDataClient.isConfigured(), areaName, isDemoFillEnabled);
        if (fetchPlan == RealtimeFetchPlan.UNAVAILABLE) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.KEY_NOT_CONFIGURED);
        }
        if (fetchPlan == RealtimeFetchPlan.DEMO) {
            return createDemoResult(nearestCityArea.get(), callTrace, "live source not connected for this area");
        }
        Optional<RealtimeAreaSnapshot> liveSnapshot =
                findLiveSnapshot(areaName, fetchPlan == RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY, callTrace);
        if (liveSnapshot.isPresent()) {
            return RealtimeAreaResult.createAvailable(
                    RealtimeAreaInfo.from(nearestCityArea.get(), liveSnapshot.get(), RealtimeDataSource.LIVE));
        }
        return realtimeSourceDecider.shouldFillDemoAfterLiveFailure(isDemoFillEnabled)
                ? createDemoResult(nearestCityArea.get(), callTrace, "live fetch failed")
                : RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.FETCH_FAILED);
    }

    // 예시 값 채움 (대체 동작 기록 포함)
    private RealtimeAreaResult createDemoResult(NearestCityArea nearestCityArea, CallTrace callTrace, String reason) {
        RealtimeAreaSnapshot demoSnapshot = demoCongestionGenerator.generateSnapshot(
                nearestCityArea.cityArea().areaName(), OffsetDateTime.now(SeoulTime.ZONE_ID));
        callTrace.add(CallRecord.createFallback(PipelineStep.S6, FallbackKind.DEMO_CROWD, reason));
        log.info("[fallback] demo crowd data used : {}", reason);
        return RealtimeAreaResult.createAvailable(
                RealtimeAreaInfo.from(nearestCityArea, demoSnapshot, RealtimeDataSource.DEMO));
    }

    private Optional<RealtimeAreaSnapshot> findLiveSnapshot(String areaName, boolean isSampleKeyCall, CallTrace callTrace) {
        CachedSnapshot cachedSnapshot = cachedSnapshotByAreaName.get(areaName);
        if (cachedSnapshot != null && cachedSnapshot.cachedAt().plus(CACHE_DURATION).isAfter(Instant.now())) {
            return Optional.of(cachedSnapshot.snapshot());
        }
        Optional<RealtimeAreaSnapshot> fetchedSnapshot = isSampleKeyCall
                ? cityDataClient.fetchAreaSnapshotWithSampleKey(areaName, callTrace)
                : cityDataClient.fetchAreaSnapshot(areaName, callTrace);
        fetchedSnapshot.ifPresent(
                snapshot -> cachedSnapshotByAreaName.put(areaName, new CachedSnapshot(snapshot, Instant.now())));
        return fetchedSnapshot;
    }

    private record CachedSnapshot(RealtimeAreaSnapshot snapshot, Instant cachedAt) {
    }
}
