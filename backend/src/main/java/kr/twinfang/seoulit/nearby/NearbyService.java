package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Optional;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 장소 주변 정보: 좌표 검증 > 시설·맛집·행사 조회 > 화면 형식 변환 (저장하지 않음)
 */
@Service
@RequiredArgsConstructor
public class NearbyService {

    // 서울을 넉넉히 감싸는 좌표 범위
    private static final double MINIMUM_LATITUDE = 37.0;
    private static final double MAXIMUM_LATITUDE = 38.0;
    private static final double MINIMUM_LONGITUDE = 126.0;
    private static final double MAXIMUM_LONGITUDE = 128.0;
    private static final List<String> RESTAURANT_CATEGORIES = List.of("restaurant");
    private static final List<String> EVENT_CATEGORIES = List.of("event", "program");
    private static final String MESSAGE_COORDINATES_OUT_OF_RANGE = "Coordinates must be in Seoul.";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;

    public NearbyResponse findNearby(double latitude, double longitude, String uiLanguage) {
        // 좌표 검증 (NaN 포함)
        if (!(latitude >= MINIMUM_LATITUDE && latitude <= MAXIMUM_LATITUDE
                && longitude >= MINIMUM_LONGITUDE && longitude <= MAXIMUM_LONGITUDE)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_COORDINATES_OUT_OF_RANGE);
        }
        String language = VisitSeoulLanguages.KOREAN.equals(uiLanguage)
                ? VisitSeoulLanguages.KOREAN
                : VisitSeoulLanguages.ENGLISH;
        CallTrace callTrace = new CallTrace();
        try {
            return new NearbyResponse(
                    toFacilities(visitSeoulMcpClient.findFacilities(latitude, longitude, language, callTrace)),
                    toPlaces(visitSeoulMcpClient.searchNearbyPlaces(
                            latitude, longitude, RESTAURANT_CATEGORIES, language, callTrace)),
                    toPlaces(visitSeoulMcpClient.searchNearbyPlaces(
                            latitude, longitude, EVENT_CATEGORIES, language, callTrace)));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    static List<NearbyResponse.NearbyFacility> toFacilities(Optional<JsonNode> content) {
        return content.map(found -> StreamSupport.stream(found.path("facilities").spliterator(), false)
                        .map(facility -> new NearbyResponse.NearbyFacility(
                                facility.path("type").asText(),
                                facility.path("name").asText(),
                                facility.path("walkMinutes").asInt(),
                                facility.path("distanceMeters").asInt()))
                        .toList())
                .orElse(List.of());
    }

    static List<NearbyResponse.NearbyPlace> toPlaces(Optional<JsonNode> content) {
        return content.map(found -> StreamSupport.stream(found.path("items").spliterator(), false)
                        .map(place -> new NearbyResponse.NearbyPlace(
                                place.path("title").asText(),
                                place.hasNonNull("address") ? place.get("address").asText() : null,
                                place.hasNonNull("walkMinutes") ? place.get("walkMinutes").asInt() : null))
                        .toList())
                .orElse(List.of());
    }
}
