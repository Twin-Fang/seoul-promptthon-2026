package kr.twinfang.seoulit.officialinfo;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import java.util.regex.Pattern;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 서울관광재단 공식 정보: ID 검증 > 캐시 > get_place로 한국어 이름·좌표 확인 > get_official_info 조회(한 번에 1건) > 화면 형식 변환
 * DB에는 저장하지 않고 메모리에만 잠시 보관
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OfficialInfoService {

    // 데이터 서버 장소 ID: 영문, 숫자, 하이픈 64자 이내
    private static final Pattern CONTENT_ID_PATTERN = Pattern.compile("[A-Za-z0-9-]{1,64}");
    // get_official_info가 받는 분류 (그 밖은 보내지 않음)
    private static final Set<String> SUPPORTED_CATEGORIES =
            Set.of("attraction", "restaurant", "shopping", "accommodation", "event");
    private static final int MAXIMUM_IMAGE_COUNT = 12;
    // 화면의 콘텐츠 보안 정책이 허용하는 재단 이미지 주소
    private static final String IMAGE_URL_PREFIX = "https://api.visitseoul.net/";
    private static final String STATUS_OK = "ok";
    private static final String STATUS_NOT_FOUND = "notFound";
    private static final String STATUS_UNAVAILABLE = "unavailable";
    // 번역해 맞춘 화면 언어판의 캐시 키 (재단 원본 언어판과 구분)
    private static final String LOCALIZED_CACHE_SUFFIX = "+localized";
    private static final String MESSAGE_INVALID_CONTENT_ID = "contentId must be 1 to 64 letters, digits or hyphens.";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;
    private final OfficialInfoCache officialInfoCache;
    private final SeoulitProperties seoulitProperties;
    private final OfficialInfoLocalizer officialInfoLocalizer;
    // get_official_info는 백엔드 전체에서 한 번에 1건 (데이터 서버의 외부 호출 한도를 함께 씀), 먼저 온 순서대로
    private final ReentrantLock searchLock = new ReentrantLock(true);

    /**
     * 화면 언어판 재단 정보: 재단의 화면 언어 글 > (없으면) 재단 한국어·영어 원문을 번역
     * 번역에 실패하면 재단이 준 언어판 그대로, 그 경우는 캐시하지 않음 (다음 요청에서 저장된 번역 사용)
     */
    public OfficialInfoResponse findOfficialInfo(String contentId, String requestedLanguage) {
        validateContentId(contentId);
        String screenLanguage = VisitSeoulLanguages.toDataServerLanguage(requestedLanguage);
        OfficialInfoResponse requestedResponse = findRawOfficialInfo(contentId, screenLanguage);
        if (!STATUS_OK.equals(requestedResponse.status()) || requestedResponse.info() == null
                || requestedResponse.info().language() == null
                || screenLanguage.equals(requestedResponse.info().language())) {
            return requestedResponse;
        }
        return officialInfoCache.find(contentId, screenLanguage + LOCALIZED_CACHE_SUFFIX)
                .orElseGet(() -> localize(contentId, screenLanguage, requestedResponse));
    }

    /**
     * 이미 메모리에 있는 화면 언어판 재단 이름 (재단 서버를 부르지 않음, 없으면 빈 값)
     */
    public Optional<String> findCachedTitle(String contentId, String requestedLanguage) {
        String screenLanguage = VisitSeoulLanguages.toDataServerLanguage(requestedLanguage);
        return officialInfoCache.find(contentId, screenLanguage + LOCALIZED_CACHE_SUFFIX)
                .or(() -> officialInfoCache.find(contentId, VisitSeoulLanguages.toOfficialInfoLanguage(requestedLanguage)))
                .map(OfficialInfoResponse::info)
                .filter(info -> screenLanguage.equals(info.language()) && info.title() != null && !info.title().isBlank())
                .map(OfficialInfoResponse.Info::title);
    }

    // 번역 원문은 재단 한국어판 우선 (한국어판 조회가 실패하면 받은 언어판), 성공했을 때만 캐시
    private OfficialInfoResponse localize(String contentId, String screenLanguage, OfficialInfoResponse requestedResponse) {
        OfficialInfoResponse.Info requestedInfo = requestedResponse.info();
        OfficialInfoResponse.Info koreanInfo = VisitSeoulLanguages.KOREAN.equals(requestedInfo.language())
                ? null
                : Optional.of(findRawOfficialInfo(contentId, VisitSeoulLanguages.KOREAN))
                        .filter(response -> STATUS_OK.equals(response.status()) && response.info() != null
                                && VisitSeoulLanguages.KOREAN.equals(response.info().language()))
                        .map(OfficialInfoResponse::info)
                        .orElse(null);
        OfficialInfoResponse.Info localizedInfo =
                officialInfoLocalizer.localize(contentId, screenLanguage, requestedInfo, koreanInfo);
        OfficialInfoResponse localizedResponse = new OfficialInfoResponse(STATUS_OK, localizedInfo);
        if (localizedInfo.isTranslated()) {
            officialInfoCache.save(contentId, screenLanguage + LOCALIZED_CACHE_SUFFIX, localizedResponse);
        }
        return localizedResponse;
    }

    // 재단이 주는 언어판 그대로 (재단이 지원하지 않는 화면 언어는 영어판)
    private OfficialInfoResponse findRawOfficialInfo(String contentId, String screenLanguage) {
        String officialLanguage = VisitSeoulLanguages.toOfficialInfoLanguage(screenLanguage);
        return officialInfoCache.find(contentId, officialLanguage)
                .orElseGet(() -> lookUpOfficialInfo(contentId, officialLanguage));
    }

    private static void validateContentId(String contentId) {
        if (!CONTENT_ID_PATTERN.matcher(contentId).matches()) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, MESSAGE_INVALID_CONTENT_ID);
        }
    }

    private OfficialInfoResponse lookUpOfficialInfo(String contentId, String language) {
        CallTrace callTrace = new CallTrace();
        try {
            // get_place 때문에 못 찾은 결과는 캐시하지 않음 (일시적 실패일 수 있음)
            return visitSeoulMcpClient.fetchPlace(contentId, VisitSeoulLanguages.KOREAN, callTrace)
                    .filter(OfficialInfoService::hasKoreanNameAndLocation)
                    .map(koreanPlace -> searchInTurn(contentId, language, koreanPlace, callTrace))
                    .orElseGet(() -> new OfficialInfoResponse(STATUS_NOT_FOUND, null));
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    // 차례를 얻은 뒤 캐시를 다시 확인: 기다리는 동안 같은 요청이 끝났으면 다시 부르지 않음
    private OfficialInfoResponse searchInTurn(
            String contentId, String language, JsonNode koreanPlace, CallTrace callTrace) {
        if (!waitForSearchTurn()) {
            log.warn("[official info] skipped : no search turn within timeout contentId={}", contentId);
            return new OfficialInfoResponse(STATUS_UNAVAILABLE, null);
        }
        try {
            return officialInfoCache.find(contentId, language).orElseGet(() -> {
                OfficialInfoResponse response = requestOfficialInfo(koreanPlace, language, callTrace);
                // unavailable은 캐시하지 않음
                if (STATUS_OK.equals(response.status()) || STATUS_NOT_FOUND.equals(response.status())) {
                    officialInfoCache.save(contentId, language, response);
                }
                return response;
            });
        } finally {
            searchLock.unlock();
        }
    }

    // 대기 한도는 데이터 서버 호출 타임아웃과 같음
    private boolean waitForSearchTurn() {
        try {
            return searchLock.tryLock(seoulitProperties.visitSeoul().timeoutSeconds(), TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    // 재단 정보는 한국어 이름과 좌표로 찾음 (language가 ko가 아니면 한국어 이름이 없는 장소)
    private static boolean hasKoreanNameAndLocation(JsonNode place) {
        String title = readText(place, "title");
        return VisitSeoulLanguages.KOREAN.equals(readText(place, "language"))
                && title != null && !title.isBlank()
                && place.path("location").path("latitude").isNumber()
                && place.path("location").path("longitude").isNumber();
    }

    private OfficialInfoResponse requestOfficialInfo(JsonNode koreanPlace, String language, CallTrace callTrace) {
        JsonNode location = koreanPlace.path("location");
        String category = koreanPlace.path("category").asText("");
        return visitSeoulMcpClient.fetchOfficialInfo(
                        readText(koreanPlace, "title"),
                        location.path("latitude").asDouble(),
                        location.path("longitude").asDouble(),
                        language,
                        SUPPORTED_CATEGORIES.contains(category) ? category : null,
                        callTrace)
                .map(OfficialInfoService::toResponse)
                .orElseGet(() -> new OfficialInfoResponse(STATUS_UNAVAILABLE, null));
    }

    static OfficialInfoResponse toResponse(JsonNode content) {
        String status = content.path("status").asText(STATUS_UNAVAILABLE);
        JsonNode info = content.path("info");
        if (!STATUS_OK.equals(status) || !info.isObject()) {
            // ok인데 info가 없으면 쓸 수 없는 응답
            return new OfficialInfoResponse(STATUS_OK.equals(status) ? STATUS_UNAVAILABLE : status, null);
        }
        List<String> images = StreamSupport.stream(info.path("images").spliterator(), false)
                .map(JsonNode::asText)
                .filter(imageUrl -> imageUrl.startsWith(IMAGE_URL_PREFIX))
                .limit(MAXIMUM_IMAGE_COUNT)
                .toList();
        return new OfficialInfoResponse(status, new OfficialInfoResponse.Info(
                readText(info, "language"),
                readText(info, "title"),
                readText(info, "summary"),
                readText(info, "hours"),
                readText(info, "closedDays"),
                readText(info, "usageFee"),
                readText(info, "address"),
                readText(info, "phone"),
                readText(info, "homepage"),
                readText(info, "officialPageUrl"),
                readText(info, "subwayInfo"),
                images,
                readText(info, "description"),
                readText(info, "categoryPath"),
                readText(info, "businessDays"),
                StreamSupport.stream(info.path("tags").spliterator(), false).map(JsonNode::asText).toList(),
                false,
                content));
    }

    // 응답의 null·누락 값은 Java null
    private static String readText(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asText() : null;
    }
}
