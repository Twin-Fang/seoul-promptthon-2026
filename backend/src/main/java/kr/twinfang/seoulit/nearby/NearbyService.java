package kr.twinfang.seoulit.nearby;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.MissingNode;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SecureImageUrl;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.liveinfo.LiveInfoService;
import kr.twinfang.seoulit.placelanguage.PlaceTermTranslations;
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
    private static final int NEARBY_PLACE_COUNT = 10;
    private static final int NEARBY_ATTRACTION_COUNT = 12;
    // 데이터 서버 장소 ID 형식: tour-123, event-abc, program-S26..., program-XML-JG251201 (출처 ID 안에 하이픈·밑줄 가능)
    private static final Pattern PLACE_ID_PATTERN = Pattern.compile("^(tour|event|program)-[A-Za-z0-9][A-Za-z0-9_-]{0,59}$");
    private static final String MESSAGE_INVALID_PLACE_ID = "Unknown place id.";
    private static final Pattern ENCODED_BYTE_PATTERN = Pattern.compile("%[0-9A-Fa-f]{2}");
    private static final String MESSAGE_COORDINATES_OUT_OF_RANGE = "Coordinates must be in Seoul.";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;
    private final NearbyDetailLocalizer nearbyDetailLocalizer;
    private final NearbyNameLocalizer nearbyNameLocalizer;
    private final NearbyOpeningHoursLocalizer nearbyOpeningHoursLocalizer;

    public NearbyResponse findNearby(double latitude, double longitude, String uiLanguage) {
        // 좌표 검증 (NaN 포함)
        if (!(latitude >= MINIMUM_LATITUDE && latitude <= MAXIMUM_LATITUDE
                && longitude >= MINIMUM_LONGITUDE && longitude <= MAXIMUM_LONGITUDE)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_COORDINATES_OUT_OF_RANGE);
        }
        String language = VisitSeoulLanguages.toDataServerLanguage(uiLanguage);
        CallTrace callTrace = new CallTrace();
        try {
            NearbyQuery query = new NearbyQuery(latitude, longitude, language, callTrace);
            // 이름·운영시간은 화면 언어로 (재단·저장된 번역만, 새 번역은 뒤에서)
            NearbyResponse nameLocalizedResponse = nearbyNameLocalizer.localize(new NearbyResponse(
                    toFacilities(visitSeoulMcpClient.findFacilities(latitude, longitude, language, callTrace), language),
                    searchPlaces(query, RESTAURANT_CATEGORIES, NEARBY_PLACE_COUNT),
                    searchPlaces(query, EVENT_CATEGORIES, NEARBY_PLACE_COUNT),
                    searchPlaces(query, ATTRACTION_CATEGORIES, NEARBY_ATTRACTION_COUNT),
                    searchPlaces(query, PROGRAM_CATEGORIES, NEARBY_PLACE_COUNT)), language);
            return nearbyOpeningHoursLocalizer.localize(nameLocalizedResponse, language);
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    /** 상세 창을 열 때 1곳 추가 조회: 형식 검증 > get_place > 필요한 값만 */
    public NearbyDetailResponse findNearbyDetail(String placeId, String uiLanguage) {
        if (!PLACE_ID_PATTERN.matcher(placeId).matches()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_INVALID_PLACE_ID);
        }
        String language = VisitSeoulLanguages.toDataServerLanguage(uiLanguage);
        CallTrace callTrace = new CallTrace();
        try {
            Optional<JsonNode> content = visitSeoulMcpClient.fetchPlace(placeId, language, callTrace);
            // 재단 글 > 저장된 번역 > 번역 > 원문 순으로 화면 언어에 맞춤
            return content.map(found -> nearbyDetailLocalizer.localize(
                            placeId, language, found, toDetail(content, language)))
                    .orElseGet(() -> toDetail(content, language));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    static NearbyDetailResponse toDetail(Optional<JsonNode> content, String language) {
        JsonNode place = content.orElse(MissingNode.getInstance());
        List<NearbyDetailResponse.Station> stations = StreamSupport.stream(place.path("subway").spliterator(), false)
                .map(station -> new NearbyDetailResponse.Station(
                        station.path("name").asText(),
                        StreamSupport.stream(station.path("lines").spliterator(), false)
                                .map(line -> PlaceTermTranslations.toLineName(line.asText(), language)).toList(),
                        station.path("distanceMeters").asInt(),
                        station.path("walkMinutes").asInt()))
                .toList();
        JsonNode access = place.path("accessibility");
        NearbyDetailResponse.Accessibility accessibility = access.isObject()
                ? new NearbyDetailResponse.Accessibility(
                        toAccessibilityText(access, "wheelchair", language),
                        toAccessibilityText(access, "elevator", language),
                        toAccessibilityText(access, "restroom", language),
                        toAccessibilityText(access, "parking", language),
                        toAccessibilityText(access, "route", language),
                        toAccessibilityText(access, "stroller", language),
                        toAccessibilityText(access, "lactationRoom", language))
                : null;
        // 장소 기본 값: 목록과 같은 변환 (조회 실패면 모두 null)
        NearbyResponse.NearbyPlace basicPlace = content.map(found -> toPlace(found, language)).orElse(null);
        return new NearbyDetailResponse(
                toNullableText(place, "summary"), toNullableText(place, "closedDays"),
                toNullableText(place, "phone"), toNullableText(place, "audience"),
                toNullableText(place, "reservationStatus"), stations, accessibility, content.orElse(null),
                toBasicPlace(basicPlace, place), false);
    }

    // 접근성 문구: 정해진 문구는 번역표로 (나머지는 원문, 화면 언어로의 번역은 NearbyDetailLocalizer)
    private static String toAccessibilityText(JsonNode access, String fieldName, String language) {
        return PlaceTermTranslations.toAccessibilityPhrase(toNullableText(access, fieldName), language);
    }

    private List<NearbyResponse.NearbyPlace> searchPlaces(NearbyQuery query, List<String> categories, int placeCount) {
        return toPlaces(visitSeoulMcpClient.searchNearbyPlaces(
                query.latitude(), query.longitude(), categories, placeCount, query.language(), query.callTrace()),
                query.language());
    }

    // 분류별 검색에 공통인 값
    private record NearbyQuery(double latitude, double longitude, String language, CallTrace callTrace) {
    }

    static List<NearbyResponse.NearbyFacility> toFacilities(Optional<JsonNode> content, String language) {
        return content.map(found -> StreamSupport.stream(found.path("facilities").spliterator(), false)
                        .map(facility -> new NearbyResponse.NearbyFacility(
                                facility.path("type").asText(),
                                facility.path("name").asText(),
                                null,
                                facility.path("walkMinutes").asInt(),
                                facility.path("distanceMeters").asInt(),
                                toNullableText(facility, "address"),
                                decodePhone(toNullableText(facility, "phone")),
                                toNullableText(facility, "openingHours"),
                                toAttributes(facility.path("attributes"), language),
                                facility))
                        .toList())
                .orElse(List.of());
    }

    private static NearbyResponse.FacilityAttributes toAttributes(JsonNode attributes, String language) {
        List<String> lines = StreamSupport.stream(attributes.path("lines").spliterator(), false)
                .map(line -> PlaceTermTranslations.toLineName(line.asText(), language))
                .toList();
        return new NearbyResponse.FacilityAttributes(
                lines,
                toNullableText(attributes, "stopNumber"),
                toNullableInteger(attributes, "availableBikes"),
                toNullableInteger(attributes, "totalRacks"),
                toNullableBoolean(attributes, "isFree"),
                toNullableBoolean(attributes, "accessible"),
                toNullableBoolean(attributes, "indoor"),
                toNullableText(attributes, "placement"),
                toNullableText(attributes, "level"));
    }

    // 일부 화장실 전화번호는 URL 인코딩된 원문 (해석 실패 시 원문 유지)
    private static String decodePhone(String phone) {
        if (phone == null || !ENCODED_BYTE_PATTERN.matcher(phone).find()) {
            return phone;
        }
        try {
            return URLDecoder.decode(phone, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException exception) {
            return phone;
        }
    }

    private static Integer toNullableInteger(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asInt() : null;
    }

    private static Boolean toNullableBoolean(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asBoolean() : null;
    }

    // 목록 변환 결과 + 좌표·영업 상태 > 상세 응답의 장소 기본 값
    private static NearbyDetailResponse.BasicPlace toBasicPlace(NearbyResponse.NearbyPlace basicPlace, JsonNode place) {
        if (basicPlace == null) {
            return null;
        }
        JsonNode location = place.path("location");
        return new NearbyDetailResponse.BasicPlace(
                basicPlace.title(), basicPlace.imageUrl(), basicPlace.address(), basicPlace.venue(),
                toNullableText(place, "category"), basicPlace.subcategory(), basicPlace.isFree(), basicPlace.source(), basicPlace.homepage(),
                basicPlace.startsOn(), basicPlace.endsOn(), basicPlace.priceText(), basicPlace.openingHours(),
                location.path("latitude").isNumber() ? location.get("latitude").asDouble() : null,
                location.path("longitude").isNumber() ? location.get("longitude").asDouble() : null,
                LiveInfoService.toOpenStatus(place));
    }

    static List<NearbyResponse.NearbyPlace> toPlaces(Optional<JsonNode> content, String language) {
        return content.map(found -> StreamSupport.stream(found.path("items").spliterator(), false)
                        .map(place -> toPlace(place, language))
                        .toList())
                .orElse(List.of());
    }

    // 장소 1건 변환 (목록 항목과 상세 조회 공통)
    static NearbyResponse.NearbyPlace toPlace(JsonNode place, String language) {
        return new NearbyResponse.NearbyPlace(
                toNullableText(place, "id"),
                place.path("title").asText(),
                toNullableText(place, "address"),
                toNullableText(place, "venue"),
                place.hasNonNull("walkMinutes") ? place.get("walkMinutes").asInt() : null,
                SecureImageUrl.from(place.path("imageUrl").asText("")),
                TourismCategoryNames.toDisplayName(toNullableText(place, "subcategory"), language),
                place.path("price").hasNonNull("isFree")
                        ? place.path("price").get("isFree").asBoolean()
                        : null,
                toNullableText(place, "source"),
                toNullableText(place, "homepage"),
                toNullableText(place.path("period"), "startsOn"),
                toNullableText(place.path("period"), "endsOn"),
                toNullableText(place.path("price"), "text"),
                toNullableText(place, "openingHours"),
                toNullableText(place, "summary"),
                place);
    }

    private static String toNullableText(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asText() : null;
    }
}
