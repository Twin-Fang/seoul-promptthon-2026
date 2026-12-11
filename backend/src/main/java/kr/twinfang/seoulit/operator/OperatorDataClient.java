package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.IntStream;
import java.util.stream.StreamSupport;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Existence;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Festival;
import kr.twinfang.seoulit.operator.OperatorDataTypes.FestivalPage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceQuery;
import kr.twinfang.seoulit.operator.OperatorDataTypes.RelatedContent;
import kr.twinfang.seoulit.operator.OperatorDataTypes.RelatedItem;
import kr.twinfang.seoulit.operator.OperatorDataTypes.SurveyArea;
import kr.twinfang.seoulit.operator.OperatorDataTypes.UpdatePage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitRates;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * 운영자 화면용 데이터 서버 조회: 화면을 열 때마다 부르고 저장·캐시하지 않음
 * 도구가 없거나 실패하면 예외 대신 빈 값 또는 unavailable
 */
@Slf4j
@Component
public class OperatorDataClient {

    private static final String TOOL_CHECK_VISIT_SEOUL = "check_visit_seoul";
    private static final String TOOL_CHECK_PLACES = "check_places";
    private static final String TOOL_FIND_RELATED_CONTENT = "find_related_content";
    private static final String TOOL_GET_VISIT_RATES = "get_visit_rates";
    private static final String TOOL_FIND_PLACE_AREA = "find_place_area";
    private static final String TOOL_LIST_VISIT_SEOUL_UPDATES = "list_visit_seoul_updates";
    private static final String TOOL_FIND_FESTIVALS = "find_festivals";

    // 묶음 크기 (데이터 서버 계약: 20곳 이하). check_places는 장소마다 실재 확인을 해서 더 작게 나눔
    private static final int VISIT_SEOUL_BATCH_SIZE = 20;
    private static final int PLACE_AREA_BATCH_SIZE = 20;
    private static final int CHECK_PLACES_BATCH_SIZE = 10;
    private static final int CHECK_PLACES_PARALLEL_BATCH_COUNT = 2;
    // match_place 동시 호출 상한(5) 중 일부만 사용해 관광객 분석 몫을 남김
    private static final int CALL_THREAD_COUNT = 3;
    // 병렬 호출 전체의 시간 한도 (match_place로 대신할 때 여기까지 못 물어본 곳은 UNAVAILABLE)
    // match_place는 약 42곳 × 1.3~1.9초를 3개씩 부르면 18~27초 걸림
    private static final Duration PARALLEL_CALL_TIME_LIMIT = Duration.ofSeconds(40);
    // 장소 하나에 보내는 이름 수 (데이터 서버 계약: 1~5개)
    private static final int MAXIMUM_NAME_COUNT = 5;
    // 근거 문구 최대 글자 수: 묶음 도구, match_place
    private static final int MAXIMUM_EVIDENCE_LENGTH = 100;
    private static final int MAXIMUM_MATCH_CONTEXT_LENGTH = 200;
    // find_festivals: limit은 지금 배포된 형식, page·pageSize는 확장 형식 (모르는 인자는 무시됨)
    private static final int FESTIVAL_LIMIT = 30;
    private static final int FESTIVAL_PAGE_SIZE = 20;
    private static final String STATUS_UNAVAILABLE = "unavailable";

    private final ToolCaller toolCaller;
    private final Duration parallelCallTimeLimit;
    // 전용 실행기: 관광객 분석이 쓰는 실행기를 빌리지 않음
    private final ExecutorService callExecutor = Executors.newFixedThreadPool(CALL_THREAD_COUNT);

    @Autowired
    public OperatorDataClient(ToolCaller toolCaller) {
        this(toolCaller, PARALLEL_CALL_TIME_LIMIT);
    }

    // 테스트에서 시간 한도를 줄일 때 사용
    OperatorDataClient(ToolCaller toolCaller, Duration parallelCallTimeLimit) {
        this.toolCaller = toolCaller;
        this.parallelCallTimeLimit = parallelCallTimeLimit;
    }

    /**
     * 장소별 비짓서울 콘텐츠 유무, key별 결과 (실패한 묶음의 장소는 빠지고, 모든 묶음이 실패하면 빈 값)
     */
    public Optional<Map<String, VisitSeoulCheck>> checkVisitSeoul(List<PlaceQuery> places) {
        List<Optional<JsonNode>> answers = splitIntoBatches(places, VISIT_SEOUL_BATCH_SIZE).stream()
                .map(batch -> toolCaller.callTool(TOOL_CHECK_VISIT_SEOUL, Map.of("places",
                        batch.stream().map(place -> Map.of("key", place.key(), "names", cleanNames(place))).toList())))
                .toList();
        return mergeResultsByKey(answers, this::toVisitSeoulCheck);
    }

    /**
     * 장소별 실재 확인, 모든 key가 들어 있음. check_places의 첫 묶음이 실패하면 match_place로 한 곳씩 확인
     */
    public Map<String, Existence> checkExistence(List<PlaceQuery> places) {
        Map<String, Existence> existenceByKey = new LinkedHashMap<>();
        places.forEach(place -> existenceByKey.put(place.key(), Existence.UNAVAILABLE));
        List<Map<String, Object>> argumentsPerBatch = splitIntoBatches(places, CHECK_PLACES_BATCH_SIZE).stream()
                .map(this::createCheckPlacesArguments)
                .toList();
        if (argumentsPerBatch.isEmpty()) {
            return existenceByKey;
        }
        Optional<JsonNode> firstAnswer = toolCaller.callTool(TOOL_CHECK_PLACES, argumentsPerBatch.get(0));
        if (firstAnswer.isEmpty()) {
            existenceByKey.putAll(checkExistenceByMatchPlace(places));
            return existenceByKey;
        }
        List<Optional<JsonNode>> answers = new ArrayList<>(List.of(firstAnswer));
        splitIntoBatches(argumentsPerBatch.subList(1, argumentsPerBatch.size()), CHECK_PLACES_PARALLEL_BATCH_COUNT)
                .forEach(parallelBatches -> answers.addAll(callInParallel(TOOL_CHECK_PLACES, parallelBatches)));
        mergeResultsByKey(answers, result -> toExistence(result.path("status").asText()))
                .ifPresent(existenceByKey::putAll);
        return existenceByKey;
    }

    /**
     * 장소 이름과 같거나 관련된 비짓서울 콘텐츠 (실패하면 status unavailable)
     */
    public RelatedContent findRelatedContent(String name) {
        return toolCaller.callTool(TOOL_FIND_RELATED_CONTENT, Map.of("name", name))
                .map(answer -> new RelatedContent(
                        answer.path("status").asText(STATUS_UNAVAILABLE),
                        readList(answer.path("items"), item -> new RelatedItem(
                                readText(item, "id"), readText(item, "title"), readText(item, "relation"),
                                readText(item, "reason"), readText(item, "url")))))
                .orElseGet(() -> new RelatedContent(STATUS_UNAVAILABLE, List.of()));
    }

    /**
     * 실태조사의 장소별 방문율과 위치 (실패하면 빈 값)
     */
    public Optional<VisitRates> fetchVisitRates() {
        return toolCaller.callTool(TOOL_GET_VISIT_RATES, Map.of())
                .map(answer -> new VisitRates(
                        readText(answer, "source"),
                        readText(answer, "sourceUrl"),
                        answer.path("sampleSize").asInt(),
                        readList(answer.path("places"), place -> new SurveyArea(
                                readText(place, "name"), place.path("visitRate").asDouble(),
                                place.path("latitude").asDouble(), place.path("longitude").asDouble()))));
    }

    /**
     * 장소별 지역 판정, key별 결과. 첫 묶음이 실패하면 나머지를 부르지 않고 빈 값
     */
    public Optional<Map<String, PlaceArea>> findPlaceAreas(List<PlaceQuery> places) {
        List<Map<String, Object>> argumentsPerBatch = splitIntoBatches(places, PLACE_AREA_BATCH_SIZE).stream()
                .map(this::createPlaceAreaArguments)
                .toList();
        if (argumentsPerBatch.isEmpty()) {
            return Optional.of(Map.of());
        }
        Optional<JsonNode> firstAnswer = toolCaller.callTool(TOOL_FIND_PLACE_AREA, argumentsPerBatch.get(0));
        if (firstAnswer.isEmpty()) {
            return Optional.empty();
        }
        List<Optional<JsonNode>> answers = new ArrayList<>(List.of(firstAnswer));
        answers.addAll(callInParallel(TOOL_FIND_PLACE_AREA, argumentsPerBatch.subList(1, argumentsPerBatch.size())));
        return mergeResultsByKey(answers, result -> new PlaceArea(
                readText(result, "status"), readText(result, "areaName"), readText(result, "basis"),
                readText(result, "outsideName")));
    }

    /**
     * 비짓서울 새 소식, 최신순 (실패하면 빈 값)
     */
    public Optional<UpdatePage> listVisitSeoulUpdates(int page, int pageSize) {
        return toolCaller.callTool(TOOL_LIST_VISIT_SEOUL_UPDATES, Map.of("page", page, "pageSize", pageSize))
                .map(answer -> new UpdatePage(
                        answer.path("page").asInt(page),
                        answer.path("pageSize").asInt(pageSize),
                        answer.path("hasNext").asBoolean(),
                        answer.path("totalCount").asInt(),
                        readList(answer.path("updates"), update -> new VisitSeoulUpdate(
                                readText(update, "cid"), readText(update, "type"), readText(update, "occurredAt"),
                                readText(update, "title"), readText(update, "url")))));
    }

    /**
     * 축제·행사 목록. 좌표와 출처는 없으면 null (실패하면 빈 값)
     * 쪽 정보가 없는 응답(지금 배포된 형식)은 다음 쪽 없음, 전체 건수 모름
     */
    public Optional<FestivalPage> findFestivals(Double latitude, Double longitude, String source, int page) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        if (latitude != null && longitude != null) {
            toolArguments.put("latitude", latitude);
            toolArguments.put("longitude", longitude);
            toolArguments.put("limit", FESTIVAL_LIMIT);
        }
        if (source != null && !source.isBlank()) {
            toolArguments.put("sources", List.of(source));
        }
        toolArguments.put("language", VisitSeoulLanguages.KOREAN);
        toolArguments.put("page", page);
        toolArguments.put("pageSize", FESTIVAL_PAGE_SIZE);
        return toolCaller.callTool(TOOL_FIND_FESTIVALS, toolArguments)
                .map(answer -> toFestivalPage(answer, source, page));
    }

    @PreDestroy
    void shutdown() {
        callExecutor.shutdown();
    }

    // check_places 대신: match_place를 한 곳씩 (이름이 없거나, 실패했거나, 시간 한도를 넘은 곳은 UNAVAILABLE)
    private Map<String, Existence> checkExistenceByMatchPlace(List<PlaceQuery> places) {
        List<PlaceQuery> namedPlaces = places.stream().filter(place -> !cleanNames(place).isEmpty()).toList();
        List<Optional<JsonNode>> answers = callInParallel(
                VisitSeoulMcpClient.TOOL_MATCH_PLACE,
                namedPlaces.stream().map(this::createMatchPlaceArguments).toList());
        Map<String, Existence> existenceByKey = new LinkedHashMap<>();
        IntStream.range(0, namedPlaces.size()).forEach(index -> existenceByKey.put(
                namedPlaces.get(index).key(),
                answers.get(index).map(this::toMatchExistence).orElse(Existence.UNAVAILABLE)));
        return existenceByKey;
    }

    // 전용 실행기에서 함께 호출, 결과는 요청 순서 (실패했거나 시간 한도를 넘어 취소한 호출은 빈 값)
    private List<Optional<JsonNode>> callInParallel(String toolName, List<Map<String, Object>> argumentsPerCall) {
        List<Callable<Optional<JsonNode>>> toolCalls = argumentsPerCall.stream()
                .<Callable<Optional<JsonNode>>>map(arguments -> () -> toolCaller.callTool(toolName, arguments))
                .toList();
        try {
            return callExecutor.invokeAll(toolCalls, parallelCallTimeLimit.toMillis(), TimeUnit.MILLISECONDS).stream()
                    .map(toolCall -> readFinishedCall(toolName, toolCall))
                    .toList();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            log.warn("[operator data] interrupted : {}", toolName);
            return Collections.nCopies(toolCalls.size(), Optional.empty());
        }
    }

    private Optional<JsonNode> readFinishedCall(String toolName, Future<Optional<JsonNode>> toolCall) {
        if (toolCall.state() == Future.State.SUCCESS) {
            return toolCall.resultNow();
        }
        log.warn("[operator data] no answer : {} {}", toolName, toolCall.state() == Future.State.FAILED
                ? toolCall.exceptionNow().getClass().getSimpleName()
                : "time limit exceeded");
        return Optional.empty();
    }

    private Map<String, Object> createCheckPlacesArguments(List<PlaceQuery> batch) {
        return Map.of("places", batch.stream().map(place -> {
            Map<String, Object> placeArguments = new LinkedHashMap<>();
            placeArguments.put("key", place.key());
            placeArguments.put("names", cleanNames(place));
            placeArguments.put("category", place.category());
            placeArguments.put("areaHint", place.areaHint());
            placeArguments.put("evidence", truncate(place.evidence(), MAXIMUM_EVIDENCE_LENGTH));
            return placeArguments;
        }).toList());
    }

    private Map<String, Object> createPlaceAreaArguments(List<PlaceQuery> batch) {
        return Map.of("places", batch.stream().map(place -> {
            Map<String, Object> placeArguments = new LinkedHashMap<>();
            placeArguments.put("key", place.key());
            placeArguments.put("placeId", place.placeId());
            placeArguments.put("names", cleanNames(place));
            placeArguments.put("areaHint", place.areaHint());
            placeArguments.put("evidence", truncate(place.evidence(), MAXIMUM_EVIDENCE_LENGTH));
            return placeArguments;
        }).toList());
    }

    private Map<String, Object> createMatchPlaceArguments(PlaceQuery place) {
        Map<String, Object> toolArguments = new LinkedHashMap<>();
        toolArguments.put("names", cleanNames(place));
        if (place.areaHint() != null && !place.areaHint().isBlank()) {
            toolArguments.put("areaHints", List.of(place.areaHint()));
        }
        if (place.evidence() != null && !place.evidence().isBlank()) {
            toolArguments.put("context", truncate(place.evidence(), MAXIMUM_MATCH_CONTEXT_LENGTH));
        }
        toolArguments.put("language", VisitSeoulLanguages.KOREAN);
        return toolArguments;
    }

    private FestivalPage toFestivalPage(JsonNode answer, String source, int page) {
        List<Festival> festivals = readList(answer.path("festivals"), festival -> new Festival(
                readText(festival, "source"), readText(festival, "id"), readText(festival, "title"),
                readText(festival, "startsOn"), readText(festival, "endsOn"),
                readInteger(festival, "distanceMeters"), readText(festival, "url"),
                readText(festival, "imageUrl")));
        // 지금 배포된 도구(쪽 정보 없는 응답)는 sources를 무시하므로 여기서 거름
        boolean needsSourceFilter = !answer.has("hasNext") && source != null && !source.isBlank();
        return new FestivalPage(
                answer.path("status").asText(STATUS_UNAVAILABLE),
                answer.path("page").asInt(page),
                answer.path("pageSize").asInt(FESTIVAL_PAGE_SIZE),
                answer.path("hasNext").asBoolean(false),
                readInteger(answer, "totalCount"),
                needsSourceFilter
                        ? festivals.stream().filter(festival -> source.equals(festival.source())).toList()
                        : festivals);
    }

    private VisitSeoulCheck toVisitSeoulCheck(JsonNode result) {
        JsonNode content = result.path("content");
        return new VisitSeoulCheck(
                "found".equals(result.path("status").asText()),
                readText(content, "url"),
                readList(content.path("missingLanguages"), JsonNode::asText),
                readText(content, "lastUpdatedOn"),
                content.path("isOutdated").asBoolean());
    }

    private Existence toExistence(String checkPlacesStatus) {
        return switch (checkPlacesStatus) {
            case "confirmed" -> Existence.CONFIRMED;
            case "unconfirmed" -> Existence.UNCONFIRMED;
            default -> Existence.UNAVAILABLE;
        };
    }

    // 관광 데이터, 인허가, 지도 중 한 곳에서라도 확인되면 실재
    private Existence toMatchExistence(JsonNode matchContent) {
        return switch (matchContent.path("status").asText()) {
            case "official", "publicData", "mapData" -> Existence.CONFIRMED;
            default -> Existence.UNCONFIRMED;
        };
    }

    // 성공한 묶음의 results를 key별로 합침 (부른 묶음이 모두 실패하면 빈 값)
    private static <T> Optional<Map<String, T>> mergeResultsByKey(
            List<Optional<JsonNode>> answers, Function<JsonNode, T> toValue) {
        if (!answers.isEmpty() && answers.stream().allMatch(Optional::isEmpty)) {
            return Optional.empty();
        }
        Map<String, T> valueByKey = new LinkedHashMap<>();
        answers.stream()
                .flatMap(Optional::stream)
                .forEach(answer -> answer.path("results").forEach(
                        result -> valueByKey.put(result.path("key").asText(), toValue.apply(result))));
        return Optional.of(valueByKey);
    }

    private static <T> List<List<T>> splitIntoBatches(List<T> items, int batchSize) {
        return IntStream.iterate(0, start -> start < items.size(), start -> start + batchSize)
                .mapToObj(start -> items.subList(start, Math.min(start + batchSize, items.size())))
                .toList();
    }

    // 빈 이름과 중복을 빼고 앞에서부터 5개
    private static List<String> cleanNames(PlaceQuery place) {
        return place.names().stream()
                .filter(Objects::nonNull)
                .map(String::strip)
                .filter(name -> !name.isEmpty())
                .distinct()
                .limit(MAXIMUM_NAME_COUNT)
                .toList();
    }

    private static String truncate(String text, int maximumLength) {
        return text == null || text.length() <= maximumLength ? text : text.substring(0, maximumLength);
    }

    private static <T> List<T> readList(JsonNode arrayNode, Function<JsonNode, T> toItem) {
        return StreamSupport.stream(arrayNode.spliterator(), false).map(toItem).toList();
    }

    // 응답에 없거나 null인 값은 Java null
    private static String readText(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asText() : null;
    }

    private static Integer readInteger(JsonNode node, String fieldName) {
        return node.hasNonNull(fieldName) ? node.get(fieldName).asInt() : null;
    }
}
