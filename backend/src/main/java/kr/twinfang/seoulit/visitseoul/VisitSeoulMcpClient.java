package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.RestClientFactory;
import kr.twinfang.seoulit.config.SeoulitProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * 재단 공식 MCP 호출: search_contents, get_content_detail, get_sync_status
 * JSON-RPC tools/call 직접 호출 (초기화 절차 없음), 타임아웃 8초, 재시도 1회
 */
@Slf4j
@Component
public class VisitSeoulMcpClient {

    public static final String TOOL_SEARCH_CONTENTS = "search_contents";
    public static final String TOOL_GET_CONTENT_DETAIL = "get_content_detail";
    public static final String TOOL_GET_SYNC_STATUS = "get_sync_status";
    // 최초 1회 + 재시도 1회
    private static final int MAXIMUM_ATTEMPT_COUNT = 2;
    private static final String JSON_RPC_VERSION = "2.0";
    private static final String JSON_RPC_METHOD = "tools/call";
    // 응답이 SSE로 오므로 두 형식 모두 허용
    private static final String ACCEPT_HEADER_VALUE = "application/json, text/event-stream";

    private final SeoulitProperties seoulitProperties;
    private final McpResponseParser mcpResponseParser;
    private final RestClient restClient;
    private final AtomicLong requestSequence = new AtomicLong();

    public VisitSeoulMcpClient(SeoulitProperties seoulitProperties, McpResponseParser mcpResponseParser) {
        this.seoulitProperties = seoulitProperties;
        this.mcpResponseParser = mcpResponseParser;
        this.restClient = RestClientFactory.createRestClient(seoulitProperties.visitSeoul().timeoutSeconds());
    }

    /**
     * 공식 콘텐츠 검색 1회 (keyword·region은 없으면 null, 실패·0건은 빈 목록)
     */
    public List<OfficialCandidate> searchContents(
            String categoryGroup, String keyword, String region, String language, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("category_group", categoryGroup);
        putIfPresent(toolArguments, "keyword", keyword);
        putIfPresent(toolArguments, "region", region);
        toolArguments.put("language", language);
        JsonNode results = callTool(PipelineStep.S3, TOOL_SEARCH_CONTENTS, toolArguments, callTrace);
        List<OfficialCandidate> officialCandidates = new ArrayList<>();
        if (results != null && results.isArray()) {
            results.forEach(resultItem -> officialCandidates.add(toOfficialCandidate(resultItem)));
        }
        return officialCandidates;
    }

    /**
     * 색인용 목록 1쪽 (키워드 없음, 쪽당 20건): 끝을 넘으면 빈 목록, 2회 모두 실패하면 빈 값
     */
    public Optional<List<OfficialCandidate>> fetchContentPage(
            String categoryGroup, String language, int pageNumber, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("category_group", categoryGroup);
        toolArguments.put("language", language);
        toolArguments.put("page", pageNumber);
        try {
            JsonNode results = callToolOrThrow(PipelineStep.S3, TOOL_SEARCH_CONTENTS, toolArguments, callTrace);
            List<OfficialCandidate> officialCandidates = new ArrayList<>();
            if (results != null && results.isArray()) {
                results.forEach(resultItem -> officialCandidates.add(toOfficialCandidate(resultItem)));
            }
            return Optional.of(officialCandidates);
        } catch (McpResponseException exception) {
            return Optional.empty();
        }
    }

    /**
     * 콘텐츠 상세 1건 (없거나 실패하면 빈 값)
     */
    public Optional<JsonNode> fetchContentDetail(String contentId, String language, CallTrace callTrace) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("id", contentId);
        toolArguments.put("language", language);
        JsonNode results = callTool(PipelineStep.S5, TOOL_GET_CONTENT_DETAIL, toolArguments, callTrace);
        return results != null && results.isObject() ? Optional.of(results) : Optional.empty();
    }

    /**
     * 재단 데이터 동기화 상태 (실패하면 빈 값)
     */
    public Optional<JsonNode> fetchSyncStatus(CallTrace callTrace) {
        JsonNode results = callTool(PipelineStep.S7, TOOL_GET_SYNC_STATUS, Map.of(), callTrace);
        return results != null && results.isObject() ? Optional.of(results) : Optional.empty();
    }

    // 도구 호출 (2회 모두 실패하면 null)
    private JsonNode callTool(
            PipelineStep pipelineStep, String toolName, Map<String, Object> toolArguments, CallTrace callTrace) {
        try {
            return callToolOrThrow(pipelineStep, toolName, toolArguments, callTrace);
        } catch (McpResponseException exception) {
            return null;
        }
    }

    // 도구 호출 (시도마다 호출 기록, 0건이면 null, 2회 모두 실패하면 예외)
    private JsonNode callToolOrThrow(
            PipelineStep pipelineStep, String toolName, Map<String, Object> toolArguments, CallTrace callTrace) {
        for (int attemptNumber = 1; attemptNumber <= MAXIMUM_ATTEMPT_COUNT; attemptNumber++) {
            Stopwatch stopwatch = Stopwatch.start();
            try {
                JsonNode results = mcpResponseParser.parseToolResults(postToolCall(toolName, toolArguments));
                int resultCount = countResults(results);
                callTrace.add(CallRecord.createSucceeded(
                        pipelineStep, CallTarget.VISIT_SEOUL_MCP, toolName, stopwatch.measureElapsedMilliseconds(),
                        resultCount));
                log.info("[visitseoul mcp] succeeded : {} {}ms results={}",
                        toolName, stopwatch.measureElapsedMilliseconds(), resultCount);
                return results;
            } catch (RestClientException | McpResponseException exception) {
                String reason = LogTextSanitizer.sanitize(
                        exception.getClass().getSimpleName() + " " + exception.getMessage());
                callTrace.add(CallRecord.createFailed(
                        pipelineStep, CallTarget.VISIT_SEOUL_MCP, toolName, stopwatch.measureElapsedMilliseconds(), reason));
                log.warn("[visitseoul mcp] failed : {} attempt={} {}ms ({})",
                        toolName, attemptNumber, stopwatch.measureElapsedMilliseconds(), reason);
            }
        }
        throw new McpResponseException("tool call failed after " + MAXIMUM_ATTEMPT_COUNT + " attempts");
    }

    private String postToolCall(String toolName, Map<String, Object> toolArguments) {
        Map<String, Object> requestBody = new LinkedHashMap<>();
        requestBody.put("jsonrpc", JSON_RPC_VERSION);
        requestBody.put("id", requestSequence.incrementAndGet());
        requestBody.put("method", JSON_RPC_METHOD);
        requestBody.put("params", Map.of("name", toolName, "arguments", toolArguments));
        // SSE 응답에 charset이 없어 바이트로 받아 UTF-8로 직접 해석
        byte[] responseBytes = restClient.post()
                .uri(seoulitProperties.visitSeoul().endpointUrl())
                .contentType(MediaType.APPLICATION_JSON)
                .header("Accept", ACCEPT_HEADER_VALUE)
                .body(requestBody)
                .retrieve()
                .body(byte[].class);
        return responseBytes == null ? null : new String(responseBytes, StandardCharsets.UTF_8);
    }

    private int countResults(JsonNode results) {
        if (results == null) {
            return 0;
        }
        return results.isArray() ? results.size() : 1;
    }

    private OfficialCandidate toOfficialCandidate(JsonNode resultItem) {
        JsonNode location = resultItem.path("location");
        return new OfficialCandidate(
                resultItem.path("id").asText(),
                resultItem.path("language").asText(null),
                resultItem.path("categoryGroup").asText(null),
                resultItem.path("title").asText(""),
                resultItem.path("summary").asText(""),
                location.path("address").asText(null),
                location.path("lat").isNumber() ? location.path("lat").asDouble() : null,
                location.path("lng").isNumber() ? location.path("lng").asDouble() : null);
    }

    private void putIfPresent(Map<String, Object> toolArguments, String argumentName, String argumentValue) {
        if (argumentValue != null && !argumentValue.isBlank()) {
            toolArguments.put(argumentName, argumentValue);
        }
    }
}
