package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 실시간 정보: 좌표 확인 > 데이터 서버 조회 > 그대로 전달 (응답 본문은 저장하지 않음)
 * get_transit은 하루 상한 초과 시 호출 없이 unavailable (재시도 없음)
 */
@Service
@RequiredArgsConstructor
public class LiveInfoService {

    private static final String STATUS_FIELD = "status";
    private static final String STATUS_UNAVAILABLE = "unavailable";
    private static final Set<String> OPEN_STATES = Set.of("open", "break", "closed");
    // 데이터 서버 장소 ID (예: tour-126508)
    private static final Pattern CONTENT_ID_PATTERN = Pattern.compile("[A-Za-z0-9_:-]{1,80}");

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;
    private final LiveInfoCache liveInfoCache;
    private final TransitDailyCallLimiter transitDailyCallLimiter;
    // 같은 지점 동시 요청은 외부 호출 1건으로 합침
    private final SingleFlight<JsonNode> singleFlight = new SingleFlight<>();

    public JsonNode findCityNow(double latitude, double longitude) {
        return find("city", latitude, longitude,
                callTrace -> visitSeoulMcpClient.fetchCityNow(latitude, longitude, callTrace));
    }

    public JsonNode findTransit(double latitude, double longitude) {
        return find("transit", latitude, longitude,
                callTrace -> transitDailyCallLimiter.tryAcquire()
                        ? visitSeoulMcpClient.fetchTransit(latitude, longitude, callTrace)
                        : Optional.empty());
    }

    /**
     * 공식 장소의 지금 영업 상태 (모르면 null)
     */
    public OpenStatusResponse findOpenStatus(String contentId) {
        if (!CONTENT_ID_PATTERN.matcher(contentId).matches()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "contentId is invalid.");
        }
        String cacheKey = "open:" + contentId;
        OpenStatusResponse cachedResponse = liveInfoCache.find(cacheKey);
        if (cachedResponse != null) {
            return cachedResponse;
        }
        CallTrace callTrace = new CallTrace();
        try {
            Optional<JsonNode> place =
                    visitSeoulMcpClient.fetchPlace(contentId, VisitSeoulLanguages.KOREAN, callTrace);
            OpenStatusResponse response = new OpenStatusResponse(place.map(LiveInfoService::toOpenStatus).orElse(null));
            // 조회 실패는 보관하지 않음
            if (place.isPresent()) {
                liveInfoCache.put(cacheKey, response);
            }
            return response;
        } finally {
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    /** 장소 원본 > 영업 상태 (모르는 상태는 null) */
    public static OpenStatusResponse.OpenStatus toOpenStatus(JsonNode place) {
        JsonNode openStatus = place.path("openStatus");
        String state = openStatus.path("state").asText();
        if (!OPEN_STATES.contains(state)) {
            return null;
        }
        return new OpenStatusResponse.OpenStatus(
                state,
                openStatus.path("opensAt").textValue(),
                openStatus.path("closesAt").textValue());
    }

    // 좌표 확인 > 보관 값 > 데이터 서버 조회 (같은 지점은 약 10m 단위)
    private JsonNode find(
            String kind, double latitude, double longitude, Function<CallTrace, Optional<JsonNode>> request) {
        if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "latitude or longitude is out of range.");
        }
        String cacheKey = String.format(Locale.ROOT, "%s:%.4f,%.4f", kind, latitude, longitude);
        JsonNode cachedContent = liveInfoCache.find(cacheKey);
        if (cachedContent != null) {
            return cachedContent;
        }
        return singleFlight.run(cacheKey, () -> fetchAndCache(cacheKey, request), sharedContent -> sharedContent);
    }

    // 호출 > 응답이 있으면 보관 (없으면 unavailable, 보관하지 않음)
    private JsonNode fetchAndCache(String cacheKey, Function<CallTrace, Optional<JsonNode>> request) {
        CallTrace callTrace = new CallTrace();
        try {
            Optional<JsonNode> content =
                    request.apply(callTrace).filter(response -> response.hasNonNull(STATUS_FIELD));
            content.ifPresent(response -> liveInfoCache.put(cacheKey, response));
            return content.orElseGet(
                    () -> JsonNodeFactory.instance.objectNode().put(STATUS_FIELD, STATUS_UNAVAILABLE));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }
}
