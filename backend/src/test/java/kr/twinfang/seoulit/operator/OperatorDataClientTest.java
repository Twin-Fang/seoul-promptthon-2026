package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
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
import org.junit.jupiter.api.Test;

class OperatorDataClientTest {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    // 병렬 호출도 기록하므로 동시 쓰기에 안전한 목록
    private final List<Call> calls = new CopyOnWriteArrayList<>();

    @Test
    void splitsPlacesIntoBatchesOfTwenty() {
        OperatorDataClient client = createClient(call -> Optional.of(answerEveryPlace(call, "notFound")));

        client.checkVisitSeoul(createPlaces(45));

        assertThat(calls).extracting(Call::toolName).containsOnly("check_visit_seoul");
        assertThat(calls).extracting(call -> ((List<?>) call.arguments().get("places")).size()).containsExactly(20, 20, 5);
    }

    @Test
    void keepsResultsOfSucceededBatchesWhenOneBatchFails() {
        OperatorDataClient client = createClient(call ->
                calls.size() == 2 ? Optional.empty() : Optional.of(answerEveryPlace(call, "notFound")));

        Optional<Map<String, VisitSeoulCheck>> result = client.checkVisitSeoul(createPlaces(45));

        assertThat(result).isPresent();
        assertThat(result.get()).hasSize(25);
    }

    @Test
    void returnsEmptyWhenVisitSeoulToolIsMissing() {
        OperatorDataClient client = createClient(call -> Optional.empty());

        Optional<Map<String, VisitSeoulCheck>> result = client.checkVisitSeoul(createPlaces(45));

        assertThat(result).isEmpty();
    }

    @Test
    void readsVisitSeoulContentOfFoundPlace() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"results":[
                  {"key":"a","status":"found","content":{"id":"KOP1","title":"광장시장","url":null,
                    "languages":["ko"],"missingLanguages":["en","ja"],"lastUpdatedOn":"2024-01-02","isOutdated":true}},
                  {"key":"b","status":"notFound","content":null}]}""")));

        Optional<Map<String, VisitSeoulCheck>> result =
                client.checkVisitSeoul(List.of(createPlace("a"), createPlace("b")));

        assertThat(result.orElseThrow())
                .containsEntry("a", new VisitSeoulCheck(true, null, List.of("en", "ja"), "2024-01-02", true))
                .containsEntry("b", new VisitSeoulCheck(false, null, List.of(), null, false));
    }

    @Test
    void fallsBackToMatchPlaceWhenCheckPlacesIsMissing() {
        OperatorDataClient client = createClient(call -> {
            if (!call.toolName().equals("match_place")) {
                return Optional.empty();
            }
            return switch (((List<?>) call.arguments().get("names")).get(0).toString()) {
                case "이름-a" -> Optional.of(readJson("{\"status\":\"mapData\"}"));
                case "이름-b" -> Optional.of(readJson("{\"status\":\"unconfirmed\"}"));
                default -> Optional.empty();
            };
        });

        Map<String, Existence> result =
                client.checkExistence(List.of(createPlace("a"), createPlace("b"), createPlace("c")));

        assertThat(result).containsEntry("a", Existence.CONFIRMED)
                .containsEntry("b", Existence.UNCONFIRMED).containsEntry("c", Existence.UNAVAILABLE);
    }

    @Test
    void asksMatchPlaceWithCleanedNamesAndHints() {
        OperatorDataClient client = createClient(call -> Optional.empty());
        PlaceQuery place = new PlaceQuery(
                "a",
                Arrays.asList(" 감꽃당 ", null, "", "감꽃당", "Gamkkotdang", "셋", "넷", "다섯", "여섯"),
                "restaurant", "Ikseon-dong", "가".repeat(300), null);

        client.checkExistence(List.of(place));

        assertThat(calls).filteredOn(call -> call.toolName().equals("match_place")).singleElement()
                .satisfies(call -> assertThat(call.arguments()).containsOnly(
                        Map.entry("names", List.of("감꽃당", "Gamkkotdang", "셋", "넷", "다섯")),
                        Map.entry("areaHints", List.of("Ikseon-dong")),
                        Map.entry("context", "가".repeat(200)),
                        Map.entry("language", "ko")));
    }

    @Test
    void marksPlacesBeyondTheFallbackTimeLimitAsUnavailable() {
        CountDownLatch neverReleased = new CountDownLatch(1);
        // slow는 한도보다 늦게 "확인됨"을 답함
        OperatorDataClient client = new OperatorDataClient(recording(call -> {
            if (!call.toolName().equals("match_place")) {
                return Optional.empty();
            }
            if (((List<?>) call.arguments().get("names")).contains("이름-slow")) {
                try {
                    neverReleased.await(3, TimeUnit.SECONDS);
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                }
            }
            return Optional.of(readJson("{\"status\":\"official\"}"));
        }), Duration.ofMillis(500));

        Map<String, Existence> result = client.checkExistence(List.of(createPlace("fast"), createPlace("slow")));

        assertThat(result).containsEntry("fast", Existence.CONFIRMED).containsEntry("slow", Existence.UNAVAILABLE);
    }

    @Test
    void marksOnlyTheFailedCheckPlacesBatchAsUnavailable() {
        OperatorDataClient client = createClient(call ->
                calls.size() == 2 ? Optional.empty() : Optional.of(answerEveryPlace(call, "confirmed")));

        Map<String, Existence> result = client.checkExistence(createPlaces(15));

        assertThat(calls).extracting(Call::toolName).containsExactly("check_places", "check_places");
        assertThat(result).hasSize(15);
        assertThat(result.values()).filteredOn(Existence.UNAVAILABLE::equals).hasSize(5);
    }

    @Test
    void asksEveryRemainingCheckPlacesBatchAfterTheFirstSucceeds() {
        OperatorDataClient client = createClient(call -> Optional.of(answerEveryPlace(call, "unconfirmed")));

        Map<String, Existence> result = client.checkExistence(createPlaces(45));

        assertThat(calls).extracting(call -> ((List<?>) call.arguments().get("places")).size())
                .containsExactlyInAnyOrder(10, 10, 10, 10, 5);
        assertThat(result).hasSize(45);
        assertThat(result.values()).containsOnly(Existence.UNCONFIRMED);
    }

    @Test
    void stopsAskingPlaceAreasWhenTheFirstBatchFails() {
        OperatorDataClient client = createClient(call -> Optional.empty());

        Optional<Map<String, PlaceArea>> result = client.findPlaceAreas(createPlaces(45));

        assertThat(calls).hasSize(1);
        assertThat(result).isEmpty();
    }

    @Test
    void readsPlaceAreasOfEveryBatch() {
        OperatorDataClient client = createClient(call -> Optional.of(answerEveryPlace(call, "ok")));

        Optional<Map<String, PlaceArea>> result = client.findPlaceAreas(createPlaces(45));

        assertThat(calls).extracting(call -> ((List<?>) call.arguments().get("places")).size())
                .containsExactlyInAnyOrder(20, 20, 5);
        assertThat(result.orElseThrow()).hasSize(45)
                .containsEntry("0", new PlaceArea("ok", null, null, null));
    }

    @Test
    void reportsRelatedContentAsUnavailableWhenCallFails() {
        OperatorDataClient client = createClient(call -> Optional.empty());

        RelatedContent result = client.findRelatedContent("광장시장");

        assertThat(result.status()).isEqualTo("unavailable");
        assertThat(result.items()).isEmpty();
    }

    @Test
    void readsRelatedContentItems() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"status":"ok","items":[
                  {"id":"KOP1","title":"광장시장","relation":"related","reason":"시장 안의 가게","url":null}]}""")));

        RelatedContent result = client.findRelatedContent("순희네 빈대떡");

        assertThat(calls).singleElement()
                .satisfies(call -> assertThat(call.arguments()).containsEntry("name", "순희네 빈대떡"));
        assertThat(result).isEqualTo(new RelatedContent(
                "ok", List.of(new RelatedItem("KOP1", "광장시장", "related", "시장 안의 가게", null))));
    }

    @Test
    void readsVisitRates() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"source":"2025 서울관광 실태조사","sourceUrl":"https://example.com","sampleSize":6067,
                 "places":[{"name":"명동","district":"도심","visitRate":75.8,"latitude":37.56,
                            "longitude":126.98,"radiusMeters":500}]}""")));

        Optional<VisitRates> result = client.fetchVisitRates();

        assertThat(result).contains(new VisitRates(
                "2025 서울관광 실태조사", "https://example.com", 6067,
                List.of(new SurveyArea("명동", 75.8, 37.56, 126.98))));
    }

    @Test
    void readsVisitSeoulUpdates() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"page":2,"pageSize":20,"hasNext":true,"totalCount":41,
                 "updates":[{"cid":"KOPsrn1p5","type":"PUBLISH","occurredAt":"2026-12-12T01:00:00Z",
                             "title":null,"url":null}]}""")));

        Optional<UpdatePage> result = client.listVisitSeoulUpdates(2, 20);

        assertThat(calls).singleElement().satisfies(call ->
                assertThat(call.arguments()).containsEntry("page", 2).containsEntry("pageSize", 20));
        assertThat(result).contains(new UpdatePage(2, 20, true, 41,
                List.of(new VisitSeoulUpdate("KOPsrn1p5", "PUBLISH", "2026-12-12T01:00:00Z", null, null))));
    }

    @Test
    void readsFestivalAnswerWithoutPageFieldsAsOldFormat() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"status":"ok","festivals":[
                  {"source":"visitSeoul","id":"F1","title":"빛초롱축제","startsOn":"2026-12-01",
                   "endsOn":"2027-01-01","latitude":37.5,"longitude":127.0,"distanceMeters":120,
                   "imageUrl":null,"url":null}]}""")));

        Optional<FestivalPage> result = client.findFestivals(37.56, 126.98, null, 1);

        assertThat(calls).singleElement().satisfies(call ->
                assertThat(call.arguments()).containsEntry("limit", 30).containsEntry("page", 1));
        assertThat(result.get().hasNext()).isFalse();
        assertThat(result.get().totalCount()).isNull();
        assertThat(result.get().festivals()).containsExactly(
                new Festival("visitSeoul", "F1", "빛초롱축제", "2026-12-01", "2027-01-01", 120, null, null));
    }

    @Test
    void filtersBySourceWhenTheOldFestivalFormatIgnoresIt() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"status":"ok","festivals":[
                  {"source":"visitSeoul","id":"F1"},
                  {"source":"seoulCulturalEvent","id":"E1"}]}""")));

        Optional<FestivalPage> result = client.findFestivals(37.56, 126.98, "seoulCulturalEvent", 1);

        assertThat(result.orElseThrow().festivals()).extracting(Festival::id).containsExactly("E1");
    }

    @Test
    void readsPageFieldsOfExtendedFestivalAnswer() {
        OperatorDataClient client = createClient(call -> Optional.of(readJson("""
                {"status":"ok","page":2,"pageSize":20,"hasNext":true,"totalCount":57,"festivals":[
                  {"source":"seoulCulturalEvent","id":"E1","title":"전시","startsOn":"2026-12-01",
                   "endsOn":"2026-12-31","distanceMeters":null,"imageUrl":null,"url":"https://example.com"}]}""")));

        Optional<FestivalPage> result = client.findFestivals(null, null, "seoulCulturalEvent", 2);

        assertThat(calls).singleElement().satisfies(call -> assertThat(call.arguments()).containsOnly(
                Map.entry("sources", List.of("seoulCulturalEvent")),
                Map.entry("language", "ko"),
                Map.entry("page", 2),
                Map.entry("pageSize", 20)));
        assertThat(result.orElseThrow().hasNext()).isTrue();
        assertThat(result.orElseThrow().totalCount()).isEqualTo(57);
        assertThat(result.orElseThrow().festivals()).singleElement()
                .satisfies(festival -> assertThat(festival.distanceMeters()).isNull());
    }

    @Test
    void returnsEmptyFestivalsWhenNoLocationAndExtendedToolIsMissing() {
        OperatorDataClient client = createClient(call -> Optional.empty());

        Optional<FestivalPage> result = client.findFestivals(null, null, null, 1);

        assertThat(result).isEmpty();
        assertThat(calls).hasSize(1);
    }

    private OperatorDataClient createClient(Function<Call, Optional<JsonNode>> answer) {
        return new OperatorDataClient(recording(answer));
    }

    private ToolCaller recording(Function<Call, Optional<JsonNode>> answer) {
        return (toolName, toolArguments) -> {
            Call call = new Call(toolName, toolArguments);
            calls.add(call);
            return answer.apply(call);
        };
    }

    // 요청한 장소마다 같은 status로 답함
    private static JsonNode answerEveryPlace(Call call, String status) {
        String results = ((List<?>) call.arguments().get("places")).stream()
                .map(place -> "{\"key\":\"" + ((Map<?, ?>) place).get("key") + "\",\"status\":\"" + status + "\"}")
                .collect(Collectors.joining(","));
        return readJson("{\"results\":[" + results + "]}");
    }

    private static List<PlaceQuery> createPlaces(int count) {
        return IntStream.range(0, count).mapToObj(index -> createPlace(String.valueOf(index))).toList();
    }

    private static PlaceQuery createPlace(String key) {
        return new PlaceQuery(key, List.of("이름-" + key), null, null, null, null);
    }

    private static JsonNode readJson(String json) {
        try {
            return OBJECT_MAPPER.readTree(json);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private record Call(String toolName, Map<String, Object> arguments) {}
}
