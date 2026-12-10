package kr.twinfang.seoulit.analysis;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.function.Function;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.citydata.RealtimeAreaService;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceService;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * 대조된 장소에 정보 붙이기: S5 공식 상세, S6 실시간 혼잡 (장소별 병렬 실행)
 */
@Service
public class PlaceDetailEnricher {

    private final OfficialPlaceService officialPlaceService;
    private final RealtimeAreaService realtimeAreaService;
    private final ExecutorService placeCallExecutor;

    public PlaceDetailEnricher(
            OfficialPlaceService officialPlaceService,
            RealtimeAreaService realtimeAreaService,
            @Qualifier(ExecutorConfig.PLACE_CALL_EXECUTOR) ExecutorService placeCallExecutor) {
        this.officialPlaceService = officialPlaceService;
        this.realtimeAreaService = realtimeAreaService;
        this.placeCallExecutor = placeCallExecutor;
    }

    /**
     * S5: 장소 번호 > 공식 정보 (같은 콘텐츠 ID는 1회만 조회, 상세를 못 받은 장소는 결과에 없음)
     */
    public Map<Integer, ResolvedOfficialPlace> resolveOfficialPlaces(
            Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex, String language, CallTrace callTrace) {
        Map<String, OfficialCandidate> candidateByContentId = matchedCandidateByPlaceIndex.values().stream()
                .collect(Collectors.toMap(
                        OfficialCandidate::contentId, Function.identity(), (first, duplicate) -> first));
        Map<String, Optional<ResolvedOfficialPlace>> officialPlaceByContentId = runInParallel(
                List.copyOf(candidateByContentId.keySet()),
                contentId -> officialPlaceService.resolveOfficialPlace(
                        candidateByContentId.get(contentId), language, callTrace));
        Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex = new HashMap<>();
        matchedCandidateByPlaceIndex.forEach((placeIndex, candidate) -> officialPlaceByContentId
                .get(candidate.contentId())
                .ifPresent(resolvedPlace -> officialPlaceByPlaceIndex.put(placeIndex, resolvedPlace)));
        return officialPlaceByPlaceIndex;
    }

    /**
     * S6: 장소 번호 > 실시간 정보 또는 없는 이유 (대조된 장소만)
     */
    public Map<Integer, RealtimeAreaResult> findRealtimeAreas(
            Map<Integer, ResolvedOfficialPlace> officialPlaceByPlaceIndex, CallTrace callTrace) {
        return runInParallel(
                List.copyOf(officialPlaceByPlaceIndex.keySet()),
                placeIndex -> {
                    ResolvedOfficialPlace resolvedPlace = officialPlaceByPlaceIndex.get(placeIndex);
                    return realtimeAreaService.findRealtimeArea(
                            resolvedPlace.officialPlaceView().latitude(),
                            resolvedPlace.officialPlaceView().longitude(),
                            callTrace);
                });
    }

    // 키마다 작업을 실행기에 올리고 모두 끝날 때까지 대기
    private <K, V> Map<K, V> runInParallel(List<K> keys, Function<K, V> task) {
        Map<K, CompletableFuture<V>> futureByKey = keys.stream()
                .collect(Collectors.toMap(
                        Function.identity(),
                        key -> CompletableFuture.supplyAsync(() -> task.apply(key), placeCallExecutor)));
        Map<K, V> resultByKey = new HashMap<>();
        futureByKey.forEach((key, future) -> resultByKey.put(key, future.join()));
        return resultByKey;
    }
}
