package kr.twinfang.seoulit.citydata;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.calllog.CallTrace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * S6 실시간 혼잡: 가장 가까운 지역 찾기 > 1km 안이면 citydata 호출 > 지역별 5분 메모리 캐시
 * 정보가 없으면 이유(RealtimeUnavailableReason)를 돌려줌
 */
@Service
@RequiredArgsConstructor
public class RealtimeAreaService {

    // 이 거리 안의 지역만 그 장소의 혼잡 정보로 인정
    public static final int MAXIMUM_AREA_DISTANCE_METERS = 1000;
    private static final Duration CACHE_DURATION = Duration.ofMinutes(5);

    private final CityAreaCatalog cityAreaCatalog;
    private final CityDataClient cityDataClient;
    private final Map<String, CachedSnapshot> cachedSnapshotByAreaName = new ConcurrentHashMap<>();

    /**
     * 좌표 1곳의 실시간 정보 (좌표가 없으면 OUT_OF_COVERAGE)
     */
    public RealtimeAreaResult findRealtimeArea(Double latitude, Double longitude, CallTrace callTrace) {
        if (!cityDataClient.isConfigured()) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.KEY_NOT_CONFIGURED);
        }
        if (latitude == null || longitude == null) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        }
        Optional<NearestCityArea> nearestCityArea = cityAreaCatalog.findNearestArea(latitude, longitude);
        if (nearestCityArea.isEmpty() || nearestCityArea.get().distanceMeters() > MAXIMUM_AREA_DISTANCE_METERS) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        }
        return findSnapshot(nearestCityArea.get().cityArea().areaName(), callTrace)
                .map(snapshot -> RealtimeAreaResult.createAvailable(RealtimeAreaInfo.from(nearestCityArea.get(), snapshot)))
                .orElseGet(() -> RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.FETCH_FAILED));
    }

    private Optional<RealtimeAreaSnapshot> findSnapshot(String areaName, CallTrace callTrace) {
        CachedSnapshot cachedSnapshot = cachedSnapshotByAreaName.get(areaName);
        if (cachedSnapshot != null && cachedSnapshot.cachedAt().plus(CACHE_DURATION).isAfter(Instant.now())) {
            return Optional.of(cachedSnapshot.snapshot());
        }
        Optional<RealtimeAreaSnapshot> fetchedSnapshot = cityDataClient.fetchAreaSnapshot(areaName, callTrace);
        fetchedSnapshot.ifPresent(
                snapshot -> cachedSnapshotByAreaName.put(areaName, new CachedSnapshot(snapshot, Instant.now())));
        return fetchedSnapshot;
    }

    private record CachedSnapshot(RealtimeAreaSnapshot snapshot, Instant cachedAt) {
    }
}
