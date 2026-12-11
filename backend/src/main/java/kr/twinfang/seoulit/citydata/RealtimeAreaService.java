package kr.twinfang.seoulit.citydata;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.RealtimeSourceDecider.RealtimeFetchPlan;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * S6 실시간 혼잡: 서울시 직접 호출(1km 안 지역, 부를 키가 있을 때) > 안 되면 데이터 서버 get_city_now > 없는 이유
 * 실제 측정값만 돌려줌 (예시 값 없음), 5분 메모리 캐시 (#134)
 */
@Service
@RequiredArgsConstructor
public class RealtimeAreaService {

    // 이 거리 안의 지역만 서울시 직접 호출 대상
    public static final int MAXIMUM_AREA_DISTANCE_METERS = 1000;
    private static final Duration CACHE_DURATION = Duration.ofMinutes(5);
    // 좌표별 보관 상한
    private static final int MAXIMUM_POINT_CACHE_COUNT = 500;
    private static final String STATUS_OK = "ok";
    // 데이터 서버: 서울이 아니거나 측정값 없음
    private static final String STATUS_NOT_FOUND = "notFound";

    private final CityAreaCatalog cityAreaCatalog;
    private final CityDataClient cityDataClient;
    private final RealtimeSourceDecider realtimeSourceDecider;
    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final Map<String, CachedSnapshot> cachedSnapshotByAreaName = new ConcurrentHashMap<>();
    private final Map<String, CachedResult> cachedResultByPoint = new ConcurrentHashMap<>();
    // 같은 지점 동시 요청은 get_city_now 1건으로 합침
    private final SingleFlight<RealtimeAreaResult> singleFlight = new SingleFlight<>();

    /**
     * 좌표 1곳의 실시간 정보 (좌표가 없거나 측정 지역 밖이면 OUT_OF_COVERAGE, 조회 실패면 FETCH_FAILED)
     */
    public RealtimeAreaResult findRealtimeArea(Double latitude, Double longitude, CallTrace callTrace) {
        if (latitude == null || longitude == null) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE);
        }
        return findFromSeoulOpenApi(latitude, longitude, callTrace)
                .map(RealtimeAreaResult::createAvailable)
                .orElseGet(() -> findFromDataServer(latitude, longitude, callTrace));
    }

    // 서울시 직접 호출 (대상이 아니거나 실패하면 빈 값)
    private Optional<RealtimeAreaInfo> findFromSeoulOpenApi(double latitude, double longitude, CallTrace callTrace) {
        Optional<NearestCityArea> nearestCityArea = cityAreaCatalog.findNearestArea(latitude, longitude)
                .filter(area -> area.distanceMeters() <= MAXIMUM_AREA_DISTANCE_METERS);
        if (nearestCityArea.isEmpty()) {
            return Optional.empty();
        }
        String areaName = nearestCityArea.get().cityArea().areaName();
        RealtimeFetchPlan fetchPlan =
                realtimeSourceDecider.decideFetchPlan(cityDataClient.isConfigured(), areaName);
        if (fetchPlan == RealtimeFetchPlan.DATA_SERVER) {
            return Optional.empty();
        }
        return findLiveSnapshot(areaName, fetchPlan == RealtimeFetchPlan.LIVE_WITH_SAMPLE_KEY, callTrace)
                .map(snapshot -> RealtimeAreaInfo.from(nearestCityArea.get(), snapshot, RealtimeDataSource.LIVE));
    }

    // 데이터 서버 조회: 보관 값 > get_city_now > 변환 (조회 실패는 보관하지 않음)
    private RealtimeAreaResult findFromDataServer(double latitude, double longitude, CallTrace callTrace) {
        // 같은 지점은 약 10m 단위
        String pointKey = String.format(Locale.ROOT, "%.4f,%.4f", latitude, longitude);
        CachedResult cachedResult = cachedResultByPoint.get(pointKey);
        if (cachedResult != null && isFresh(cachedResult.cachedAt())) {
            return cachedResult.result();
        }
        return singleFlight.run(
                pointKey, () -> fetchCityNowResult(pointKey, latitude, longitude, callTrace), sharedResult -> sharedResult);
    }

    // get_city_now 호출 > 변환 > 보관
    private RealtimeAreaResult fetchCityNowResult(
            String pointKey, double latitude, double longitude, CallTrace callTrace) {
        Optional<JsonNode> cityNow = visitSeoulMcpClient.fetchCityNow(latitude, longitude, callTrace)
                .filter(RealtimeAreaService::isAnswered);
        if (cityNow.isEmpty()) {
            return RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.FETCH_FAILED);
        }
        RealtimeAreaResult result = CityNowMapper.toRealtimeAreaInfo(cityNow.get())
                .map(RealtimeAreaResult::createAvailable)
                .orElseGet(() -> RealtimeAreaResult.createUnavailable(RealtimeUnavailableReason.OUT_OF_COVERAGE));
        // 한도 초과: 전체 비우기 (수명이 짧아 손실 작음)
        if (cachedResultByPoint.size() >= MAXIMUM_POINT_CACHE_COUNT) {
            cachedResultByPoint.clear();
        }
        cachedResultByPoint.put(pointKey, new CachedResult(result, Instant.now()));
        return result;
    }

    // unavailable 은 지금 조회 불가
    private static boolean isAnswered(JsonNode cityNow) {
        String status = cityNow.path("status").asText();
        return STATUS_OK.equals(status) || STATUS_NOT_FOUND.equals(status);
    }

    private Optional<RealtimeAreaSnapshot> findLiveSnapshot(String areaName, boolean isSampleKeyCall, CallTrace callTrace) {
        CachedSnapshot cachedSnapshot = cachedSnapshotByAreaName.get(areaName);
        if (cachedSnapshot != null && isFresh(cachedSnapshot.cachedAt())) {
            return Optional.of(cachedSnapshot.snapshot());
        }
        Optional<RealtimeAreaSnapshot> fetchedSnapshot = isSampleKeyCall
                ? cityDataClient.fetchAreaSnapshotWithSampleKey(areaName, callTrace)
                : cityDataClient.fetchAreaSnapshot(areaName, callTrace);
        fetchedSnapshot.ifPresent(
                snapshot -> cachedSnapshotByAreaName.put(areaName, new CachedSnapshot(snapshot, Instant.now())));
        return fetchedSnapshot;
    }

    private static boolean isFresh(Instant cachedAt) {
        return cachedAt.plus(CACHE_DURATION).isAfter(Instant.now());
    }

    private record CachedSnapshot(RealtimeAreaSnapshot snapshot, Instant cachedAt) {
    }

    private record CachedResult(RealtimeAreaResult result, Instant cachedAt) {
    }
}
