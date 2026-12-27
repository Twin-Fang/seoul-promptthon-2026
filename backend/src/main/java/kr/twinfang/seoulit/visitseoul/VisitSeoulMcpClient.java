package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Stream;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.operator.ToolCaller;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 서울릿 데이터 서버 MCP 호출: match_place, get_place, get_data_status, find_facilities, search_places, get_official_info,
 * 관리자 설정 도구 3개 (list_settings, update_setting, get_setting_history)
 * JSON-RPC tools/call 직접 호출 (초기화 절차 없음), Bearer 인증, 타임아웃 8초, 재시도 1회
 * (get_official_info·update_setting 등은 재시도 없음)
 */
@Slf4j
@Component
public class VisitSeoulMcpClient implements ToolCaller {

    public static final String TOOL_MATCH_PLACE = "match_place";
    public static final String TOOL_FIND_FACILITIES = "find_facilities";
    public static final String TOOL_SEARCH_PLACES = "search_places";
    public static final String TOOL_GET_PLACE = "get_place";
    public static final String TOOL_GET_DATA_STATUS = "get_data_status";
    public static final String TOOL_GET_OFFICIAL_INFO = "get_official_info";
    public static final String TOOL_GET_CITY_NOW = "get_city_now";
    public static final String TOOL_GET_TRANSIT = "get_transit";
    public static final String TOOL_LIST_SETTINGS = "list_settings";
    public static final String TOOL_UPDATE_SETTING = "update_setting";
    public static final String TOOL_GET_SETTING_HISTORY = "get_setting_history";
    // 재시도 없음: 외부 호출 한도를 함께 쓰는 도구, 다시 부르면 이력이 두 번 남는 설정 수정
    private static final Set<String> TOOLS_WITHOUT_RETRY =
            Set.of(TOOL_GET_OFFICIAL_INFO, TOOL_GET_CITY_NOW, TOOL_GET_TRANSIT, TOOL_UPDATE_SETTING);
    // 최초 1회 + 재시도 1회
    private static final int MAXIMUM_ATTEMPT_COUNT = 2;
    private static final String JSON_RPC_VERSION = "2.0";
    private static final String JSON_RPC_METHOD = "tools/call";
    // 두 형식 모두 허용 (MCP 규격)
    private static final String ACCEPT_HEADER_VALUE = "application/json, text/event-stream";
    // 주변 정보: 시설 종류, 시설 반경, 장소 반경
    private static final List<String> NEARBY_FACILITY_TYPES = List.of("subway", "bus", "bike", "toilet", "touristInformation");
    private static final int NEARBY_FACILITY_RADIUS_METERS = 500;
    private static final int NEARBY_PLACE_RADIUS_METERS = 800;
    // 이름 검색 결과 수: 이름이 겹치는 항목 중에서 맞는 것을 고를 후보
    private static final int NAME_SEARCH_PAGE_SIZE = 10;
    // match_place 동시 호출 상한 (데이터 서버 계약: 5개 이하)
    private static final int MAXIMUM_CONCURRENT_MATCH_COUNT = 5;
    // match_place 후보 수 (데이터 서버 계약 상한 10, 투어형 항목은 순위가 뒤라 5개면 누락) (#70)
    private static final int MATCH_CANDIDATE_LIMIT = 10;
    // match_place context 최대 글자 수
    private static final int MAXIMUM_CONTEXT_LENGTH = 200;

    private final SeoulitProperties seoulitProperties;
    private final McpResponseParser mcpResponseParser;
    private final DataServerResponseMapper dataServerResponseMapper;
    private final RestClient restClient;
    private final AtomicLong requestSequence = new AtomicLong();
    private final Semaphore matchPermits = new Semaphore(MAXIMUM_CONCURRENT_MATCH_COUNT);

    public VisitSeoulMcpClient(
            SeoulitProperties seoulitProperties,
            McpResponseParser mcpResponseParser,
            DataServerResponseMapper dataServerResponseMapper) {
        this.seoulitProperties = seoulitProperties;
        this.mcpResponseParser = mcpResponseParser;
        this.dataServerResponseMapper = dataServerResponseMapper;
        this.restClient = RestClientFactory.createRestClient(seoulitProperties.visitSeoul().timeoutSeconds());
    }

    /**
     * 영상에서 뽑은 장소 1건 대조 (이름이 없거나 실패하면 빈 결과)
     */
    public PlaceMatchAnswer matchPlace(ExtractedPlace extractedPlace, CallTrace callTrace) {
        List<String> names = Stream.of(extractedPlace.nameKo(), extractedPlace.nameOriginal(), extractedPlace.nameEn())
                .filter(name -> name != null && !name.isBlank())
                .map(String::strip)
                .distinct()
                .toList();
        if (names.isEmpty()) {
            return PlaceMatchAnswer.createEmpty();
        }
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("names", names);
        // 동네 힌트: 로마자, 한글 (음식점·카페는 동네가 확인돼야 확정)
        List<String> areaHints = Stream.of(extractedPlace.areaHint(), extractedPlace.areaHintKo())
                .filter(areaHint -> areaHint != null && !areaHint.isBlank())
                .toList();
        if (!areaHints.isEmpty()) {
            toolArguments.put("areaHints", areaHints);
        }
        putIfPresent(toolArguments, "context", truncateContext(extractedPlace.evidence()));
        toolArguments.put("language", VisitSeoulLanguages.KOREAN);
        toolArguments.put("limit", MATCH_CANDIDATE_LIMIT);
        matchPermits.acquireUninterruptibly();
        try {
            JsonNode content = callTool(PipelineStep.S3, TOOL_MATCH_PLACE, toolArguments, callTrace);
            return content == null
                    ? PlaceMatchAnswer.createEmpty()
                    : dataServerResponseMapper.toMatchAnswer(content);
        } finally {
            matchPermits.release();
        }
    }

    /**
     * 좌표 주변 시설: 지하철, 버스, 따릉이, 화장실 (실패하면 빈 값)
     */
    public Optional<JsonNode> findFacilities(double latitude, double longitude, String language, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("latitude", latitude);
        toolArguments.put("longitude", longitude);
        toolArguments.put("types", NEARBY_FACILITY_TYPES);
        toolArguments.put("radiusMeters", NEARBY_FACILITY_RADIUS_METERS);
        // 종류마다 가장 가까운 1곳
        toolArguments.put("limitPerType", 1);
        toolArguments.put("language", language);
        return Optional.ofNullable(callTool(PipelineStep.S7, TOOL_FIND_FACILITIES, toolArguments, callTrace));
    }

    /**
     * 좌표 주변 장소·행사, 가까운 순 (실패하면 빈 값)
     */
    public Optional<JsonNode> searchNearbyPlaces(
            double latitude, double longitude, List<String> categories, int placeCount, String language,
            CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("near", Map.of(
                "latitude", latitude, "longitude", longitude, "radiusMeters", NEARBY_PLACE_RADIUS_METERS));
        toolArguments.put("categories", categories);
        toolArguments.put("language", language);
        toolArguments.put("pageSize", placeCount);
        return Optional.ofNullable(callTool(PipelineStep.S7, TOOL_SEARCH_PLACES, toolArguments, callTrace));
    }

    /**
     * 이름으로 장소·행사 검색 (onDate가 있으면 그날 열리는 것만, 실패하면 빈 값)
     */
    public Optional<JsonNode> searchPlacesByName(
            String name, List<String> categories, LocalDate onDate, String language, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("query", name);
        toolArguments.put("categories", categories);
        toolArguments.put("language", language);
        toolArguments.put("pageSize", NAME_SEARCH_PAGE_SIZE);
        if (onDate != null) {
            toolArguments.put("startDate", onDate.toString());
            toolArguments.put("endDate", onDate.toString());
        }
        return Optional.ofNullable(callTool(PipelineStep.S7, TOOL_SEARCH_PLACES, toolArguments, callTrace));
    }

    /**
     * 서울관광재단 공식 정보 1건, 이름은 한국어, 분류는 없으면 null (실패하면 빈 값)
     */
    public Optional<JsonNode> fetchOfficialInfo(
            String name, double latitude, double longitude, String language, String category, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("name", name);
        toolArguments.put("latitude", latitude);
        toolArguments.put("longitude", longitude);
        toolArguments.put("language", language);
        putIfPresent(toolArguments, "category", category);
        return Optional.ofNullable(callTool(PipelineStep.S7, TOOL_GET_OFFICIAL_INFO, toolArguments, callTrace));
    }

    /**
     * 좌표 근처의 지금 상황: 혼잡도와 예측, 날씨, 대기질, 주변 행사 (실패하면 빈 값)
     */
    public Optional<JsonNode> fetchCityNow(double latitude, double longitude, CallTrace callTrace) {
        return fetchByPoint(TOOL_GET_CITY_NOW, latitude, longitude, callTrace);
    }

    /**
     * 좌표 주변 교통: 지하철·버스 도착, 주차장, 따릉이 (실패하면 빈 값)
     */
    public Optional<JsonNode> fetchTransit(double latitude, double longitude, CallTrace callTrace) {
        return fetchByPoint(TOOL_GET_TRANSIT, latitude, longitude, callTrace);
    }

    private Optional<JsonNode> fetchByPoint(String toolName, double latitude, double longitude, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("latitude", latitude);
        toolArguments.put("longitude", longitude);
        return Optional.ofNullable(callTool(PipelineStep.S7, toolName, toolArguments, callTrace));
    }

    /**
     * 자체 RAG 색인용 목록: 데이터 서버가 검색을 맡아 항상 빈 목록
     */
    public Optional<List<OfficialCandidate>> fetchContentPage(
            String categoryGroup, String language, int pageNumber, CallTrace callTrace) {
        return Optional.of(List.of());
    }

    /**
     * 장소 상세 1건 (없거나 실패하면 빈 값)
     */
    public Optional<JsonNode> fetchContentDetail(String contentId, String language, CallTrace callTrace) {
        return fetchPlace(contentId, language, callTrace).map(dataServerResponseMapper::toDetail);
    }

    /**
     * get_place 결과 그대로 1건 (없거나 실패하면 빈 값)
     */
    public Optional<JsonNode> fetchPlace(String contentId, String language, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("id", contentId);
        toolArguments.put("language", language);
        return Optional.ofNullable(callTool(PipelineStep.S5, TOOL_GET_PLACE, toolArguments, callTrace));
    }

    /**
     * 데이터 동기화 상태 (실패하면 빈 값)
     */
    public Optional<JsonNode> fetchSyncStatus(CallTrace callTrace) {
        return Optional.ofNullable(callTool(PipelineStep.S7, TOOL_GET_DATA_STATUS, Map.of(), callTrace))
                .map(dataServerResponseMapper::toSyncStatus);
    }

    /**
     * 관리자 설정 목록 (실패하면 예외: 화면에 원인을 보여 줌)
     */
    public JsonNode listSettings() {
        return callToolOrThrow(TOOL_LIST_SETTINGS, Map.of());
    }

    /**
     * 관리자 설정 1건 수정, 값이 비면 기본값으로 복귀 (재시도 없음, 실패하면 예외)
     */
    public JsonNode updateSetting(String key, String value, String changedBy, String reason) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("key", key);
        toolArguments.put("value", value);
        toolArguments.put("changedBy", changedBy);
        putIfPresent(toolArguments, "reason", reason);
        return callToolOrThrow(TOOL_UPDATE_SETTING, toolArguments);
    }

    /**
     * 관리자 설정 변경 이력, 최신 순 (실패하면 예외)
     */
    public JsonNode fetchSettingHistory(String key, int limit) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("key", key);
        toolArguments.put("limit", limit);
        return callToolOrThrow(TOOL_GET_SETTING_HISTORY, toolArguments);
    }

    // 관리자 도구 호출: 도구에 따라 재시도, 마지막 실패를 그대로 던짐
    private JsonNode callToolOrThrow(String toolName, Map<String, Object> toolArguments) {
        int maximumAttemptCount = TOOLS_WITHOUT_RETRY.contains(toolName) ? 1 : MAXIMUM_ATTEMPT_COUNT;
        return callToolOrThrow(PipelineStep.S7, toolName, toolArguments, new CallTrace(), maximumAttemptCount);
    }

    /**
     * 운영자 화면용 도구 호출: 어떤 도구든 재시도 없음, match_place는 분석과 동시 호출 상한을 함께 씀 (실패하면 빈 값)
     */
    @Override
    public Optional<JsonNode> callTool(String toolName, Map<String, Object> toolArguments) {
        boolean isMatchCall = TOOL_MATCH_PLACE.equals(toolName);
        if (isMatchCall) {
            matchPermits.acquireUninterruptibly();
        }
        try {
            return Optional.ofNullable(callTool(PipelineStep.S7, toolName, toolArguments, new CallTrace(), 1));
        } finally {
            if (isMatchCall) {
                matchPermits.release();
            }
        }
    }

    // 분석 경로의 도구 호출: 도구에 따라 재시도 (실패하면 null)
    private JsonNode callTool(
            PipelineStep pipelineStep, String toolName, Map<String, Object> toolArguments, CallTrace callTrace) {
        // 데이터 서버의 외부 호출 한도를 서버 전체가 함께 씀
        int maximumAttemptCount = TOOLS_WITHOUT_RETRY.contains(toolName) ? 1 : MAXIMUM_ATTEMPT_COUNT;
        return callTool(pipelineStep, toolName, toolArguments, callTrace, maximumAttemptCount);
    }

    // 도구 호출 (실패하면 null)
    private JsonNode callTool(
            PipelineStep pipelineStep, String toolName, Map<String, Object> toolArguments, CallTrace callTrace,
            int maximumAttemptCount) {
        try {
            return callToolOrThrow(pipelineStep, toolName, toolArguments, callTrace, maximumAttemptCount);
        } catch (RestClientException | McpResponseException exception) {
            return null;
        }
    }

    // 도구 호출: 시도마다 호출 기록, 재시도 불가 오류는 즉시 중단 (실패하면 마지막 예외)
    private JsonNode callToolOrThrow(
            PipelineStep pipelineStep, String toolName, Map<String, Object> toolArguments, CallTrace callTrace,
            int maximumAttemptCount) {
        RuntimeException lastFailure = new McpResponseException("no attempt");
        for (int attemptNumber = 1; attemptNumber <= maximumAttemptCount; attemptNumber++) {
            Stopwatch stopwatch = Stopwatch.start();
            try {
                JsonNode content = mcpResponseParser.parseStructuredContent(postToolCall(toolName, toolArguments));
                int resultCount = countResults(content);
                callTrace.add(CallRecord.createSucceeded(
                        pipelineStep, CallTarget.VISIT_SEOUL_MCP, toolName, stopwatch.measureElapsedMilliseconds(),
                        resultCount));
                log.info("[data server mcp] succeeded : {} {}ms results={}",
                        toolName, stopwatch.measureElapsedMilliseconds(), resultCount);
                return content;
            } catch (RestClientException | McpResponseException exception) {
                String reason = LogTextSanitizer.sanitize(
                        exception.getClass().getSimpleName() + " " + exception.getMessage());
                callTrace.add(CallRecord.createFailed(
                        pipelineStep, CallTarget.VISIT_SEOUL_MCP, toolName, stopwatch.measureElapsedMilliseconds(), reason));
                log.warn("[data server mcp] failed : {} attempt={} {}ms ({})",
                        toolName, attemptNumber, stopwatch.measureElapsedMilliseconds(), reason);
                lastFailure = exception;
                if (exception instanceof McpResponseException responseException && !responseException.isRetryable()) {
                    break;
                }
            }
        }
        throw lastFailure;
    }

    private String postToolCall(String toolName, Map<String, Object> toolArguments) {
        Map<String, Object> requestBody = new LinkedHashMap<>();
        requestBody.put("jsonrpc", JSON_RPC_VERSION);
        requestBody.put("id", requestSequence.incrementAndGet());
        requestBody.put("method", JSON_RPC_METHOD);
        requestBody.put("params", Map.of("name", toolName, "arguments", toolArguments));
        // SSE 응답은 charset이 없을 수 있어 바이트로 받아 UTF-8로 직접 해석
        byte[] responseBytes = restClient.post()
                .uri(seoulitProperties.visitSeoul().endpointUrl())
                .contentType(MediaType.APPLICATION_JSON)
                .header("Accept", ACCEPT_HEADER_VALUE)
                .headers(headers -> {
                    if (seoulitProperties.visitSeoul().hasToken()) {
                        headers.setBearerAuth(seoulitProperties.visitSeoul().token());
                    }
                })
                .body(requestBody)
                .retrieve()
                .body(byte[].class);
        return responseBytes == null ? null : new String(responseBytes, StandardCharsets.UTF_8);
    }

    // match_place는 places 건수, 그 외는 1건
    private int countResults(JsonNode content) {
        return content.path("places").isArray() ? content.path("places").size() : 1;
    }

    private String truncateContext(String evidence) {
        return evidence == null || evidence.length() <= MAXIMUM_CONTEXT_LENGTH
                ? evidence
                : evidence.substring(0, MAXIMUM_CONTEXT_LENGTH);
    }

    private void putIfPresent(Map<String, Object> toolArguments, String argumentName, String argumentValue) {
        if (argumentValue != null && !argumentValue.isBlank()) {
            toolArguments.put(argumentName, argumentValue);
        }
    }
}
