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
 * 장소 주변 정보: 좌표 검증 > 시설·맛집·행사·가볼 만한 곳·프로그램 조회 > 화면 형식 변환 (저장하지 않음)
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
    private static final List<String> EVENT_CATEGORIES = List.of("event");
    private static final List<String> ATTRACTION_CATEGORIES = List.of("attraction");
    private static final List<String> PROGRAM_CATEGORIES = List.of("program");
    // 분류별 장소 수, 가볼 만한 곳은 가로 카드 줄이라 더 많이
    private static final int NEARBY_PLACE_COUNT = 3;
    private static final int NEARBY_ATTRACTION_COUNT = 6;
    private static final String SECURE_URL_PREFIX = "https://";
    private static final String INSECURE_URL_PREFIX = "http://";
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
            NearbyQuery query = new NearbyQuery(latitude, longitude, language, callTrace);
            return new NearbyResponse(
                    toFacilities(visitSeoulMcpClient.findFacilities(latitude, longitude, language, callTrace)),
                    searchPlaces(query, RESTAURANT_CATEGORIES, NEARBY_PLACE_COUNT),
                    searchPlaces(query, EVENT_CATEGORIES, NEARBY_PLACE_COUNT),
                    searchPlaces(query, ATTRACTION_CATEGORIES, NEARBY_ATTRACTION_COUNT),
                    searchPlaces(query, PROGRAM_CATEGORIES, NEARBY_PLACE_COUNT));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    private List<NearbyResponse.NearbyPlace> searchPlaces(NearbyQuery query, List<String> categories, int placeCount) {
        return toPlaces(visitSeoulMcpClient.searchNearbyPlaces(
                query.latitude(), query.longitude(), categories, placeCount, query.language(), query.callTrace()));
    }

    // 분류별 검색에 공통인 값
    private record NearbyQuery(double latitude, double longitude, String language, CallTrace callTrace) {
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
                                place.hasNonNull("venue") ? place.get("venue").asText() : null,
                                place.hasNonNull("walkMinutes") ? place.get("walkMinutes").asInt() : null,
                                toSecureImageUrl(place.path("imageUrl").asText("")),
                                place.hasNonNull("subcategory") ? place.get("subcategory").asText() : null,
                                place.path("price").hasNonNull("isFree")
                                        ? place.path("price").get("isFree").asBoolean()
                                        : null))
                        .toList())
                .orElse(List.of());
    }

    // 원본 사진 주소 > https 주소 (https 화면에서 http 사진은 차단됨, 그 외 형식은 null)
    private static String toSecureImageUrl(String imageUrl) {
        if (imageUrl.startsWith(INSECURE_URL_PREFIX)) {
            return SECURE_URL_PREFIX + imageUrl.substring(INSECURE_URL_PREFIX.length());
        }
        return imageUrl.startsWith(SECURE_URL_PREFIX) ? imageUrl : null;
    }
}
