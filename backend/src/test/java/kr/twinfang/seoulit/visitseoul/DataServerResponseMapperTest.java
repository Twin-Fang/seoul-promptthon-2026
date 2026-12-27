package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.config.SeoulitProperties;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class DataServerResponseMapperTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final DataServerResponseMapper mapper = new DataServerResponseMapper(objectMapper);

    // get_place 응답 > 기존 상세 형식 (OfficialPlaceView가 그대로 읽음)
    @Test
    void convertsPlaceDetailIntoOfficialPlaceView() throws Exception {
        String placeDetail = """
                {"id":"tour-132183","category":"shopping","title":"광장시장","language":"ko","summary":null,
                 "address":"서울특별시 종로구 창경궁로 88","location":{"latitude":37.5701,"longitude":126.9998},
                 "openingHours":null,"availableLanguages":["en","ja","ko"],
                 "subway":[{"name":"종로5가","lines":["1호선"],"distanceMeters":202,"walkMinutes":3}],
                 "updatedAt":"2026-12-10T08:15:22.794Z","phone":"02-2267-0291","closedDays":"일요일",
                 "imageUrl":"http://tong.visitkorea.or.kr/a.jpg","price":{"isFree":true,"text":null},"period":null,
                 "accessibility":{"wheelchair":"대여 가능","elevator":null},
                 "titles":[{"language":"en","title":"Gwangjang Market"}]}""";

        OfficialPlaceView view = OfficialPlaceView.fromDetail(mapper.toDetail(objectMapper.readTree(placeDetail)));

        assertThat(view.contentId()).isEqualTo("tour-132183");
        assertThat(view.baseId()).isEqualTo("tour-132183");
        assertThat(view.title()).isEqualTo("광장시장");
        assertThat(view.address()).isEqualTo("서울특별시 종로구 창경궁로 88");
        assertThat(view.latitude()).isEqualTo(37.5701);
        assertThat(view.subwayInfo()).isEqualTo("종로5가 (1호선) 202m");
        assertThat(view.operatingHours()).isNull();
        assertThat(view.availableLanguages()).containsExactly("ko", "en", "ja");
        assertThat(view.sourceFetchedAt()).isNotNull();
        assertThat(view.extras().phone()).isEqualTo("02-2267-0291");
        assertThat(view.extras().closedDays()).isEqualTo("일요일");
        assertThat(view.extras().imageUrl()).isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
        assertThat(view.extras().isFree()).isTrue();
        assertThat(view.extras().startsOn()).isNull();
        assertThat(view.extras().accessibility()).containsOnlyKeys("wheelchair");
        assertThat(view.extras().titles()).extracting(OfficialPlaceExtras.LocalizedTitle::title)
                .containsExactly("Gwangjang Market");
    }

    // status official > 첫 번째 장소가 확정
    @Test
    void confirmsFirstPlaceOnlyWhenStatusIsOfficial() throws Exception {
        String official = """
                {"status":"official","places":[
                  {"id":"tour-132183","category":"shopping","title":"광장시장","language":"ko","summary":null,
                   "address":"서울","location":{"latitude":37.5,"longitude":126.9},"score":1.0,"matchType":"name"},
                  {"id":"tour-2","category":"shopping","title":"비슷한 곳","language":"ko","location":null,
                   "score":0.3,"matchType":"semantic"}]}""";

        PlaceMatchAnswer answer = mapper.toMatchAnswer(objectMapper.readTree(official));

        assertThat(answer.confirmedContentId()).isEqualTo("tour-132183");
        assertThat(answer.hits()).extracting(hit -> hit.candidate().contentId()).containsExactly("tour-132183", "tour-2");
        assertThat(answer.hits().get(1).isSemantic()).isTrue();
        assertThat(answer.hits().get(1).candidate().latitude()).isNull();
        assertThat(mapper.toMatchAnswer(objectMapper.readTree(official.replace("\"official\"", "\"unconfirmed\"")))
                .confirmedContentId()).isNull();
    }

    // status publicData·mapData > 해당 목록의 첫 번째를 위치 확인 가게로
    @Test
    void readsLocatedPlaceFromBusinessesAndMapPlaces() throws Exception {
        String matched = """
                {"status":"mapData","places":[],
                 "businesses":[{"id":"b-1","name":"어니언","businessType":"카페","address":"서울 종로구",
                   "location":{"latitude":37.57,"longitude":126.98},"phone":"02-000-0000"}],
                 "mapPlaces":[{"id":"1","name":"어니언 안국","category":"카페","address":"서울 종로구 계동길 5",
                   "location":{"latitude":37.577,"longitude":126.986},"phone":null,
                   "url":"https://place.map.kakao.com/1"}]}""";

        LocatedPlace mapPlace = mapper.toMatchAnswer(objectMapper.readTree(matched)).locatedPlace();
        LocatedPlace business = mapper
                .toMatchAnswer(objectMapper.readTree(matched.replace("\"mapData\"", "\"publicData\"")))
                .locatedPlace();

        assertThat(mapPlace.name()).isEqualTo("어니언 안국");
        assertThat(mapPlace.phone()).isNull();
        assertThat(mapPlace.mapUrl()).isEqualTo("https://place.map.kakao.com/1");
        assertThat(business.name()).isEqualTo("어니언");
        assertThat(business.businessType()).isEqualTo("카페");
        assertThat(mapper.toMatchAnswer(objectMapper.readTree(matched.replace("\"mapData\"", "\"unconfirmed\"")))
                .locatedPlace()).isNull();
    }

    @Test
    void keepsDataServerIdsAsBaseId() {
        assertThat(ContentIdParser.toBaseId("tour-132183")).isEqualTo("tour-132183");
        assertThat(ContentIdParser.toBaseId("ENP031927")).isEqualTo("031927");
    }

    
    @Nested
    class OfficialPlaceServiceFallbackTest {

    private static final String KOREAN_DETAIL_JSON = """
            {"id":"KOP000072","baseId":"000072","title":"경복궁","categoryGroup":"attraction",
             "location":{"address":"서울 종로구 사직로 161","lat":37.5796,"lng":126.977},
             "langCids":{"ko":"KOP000072","en":"ENP000072"}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final VisitSeoulMcpClient visitSeoulMcpClient = mock(VisitSeoulMcpClient.class);
    private final OfficialPlaceRepository officialPlaceRepository = mock(OfficialPlaceRepository.class);
    private final OfficialPlaceService officialPlaceService =
            new OfficialPlaceService(visitSeoulMcpClient, officialPlaceRepository, objectMapper);

    // 상세 조회 실패 시 기한(24시간) 지난 캐시라도 사용
    @Test
    void usesStaleCacheWhenDetailFetchFails() throws Exception {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.of(createStalePlace()));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace("ENP000072", "en", new CallTrace());

        assertThat(resolvedPlace).isPresent();
        assertThat(resolvedPlace.get().officialPlaceView().title()).isEqualTo("경복궁");
    }

    @Test
    void returnsEmptyWhenDetailFetchFailsAndNoCacheExists() {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.empty());

        assertThat(officialPlaceService.resolveOfficialPlace("ENP000072", "en", new CallTrace())).isEmpty();
    }

    // 상세도 저장값도 없으면 검색 색인의 공식 정보로 표시 (#65)
    @Test
    void usesIndexedCandidateWhenDetailFetchFailsAndNoCacheExists() {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.empty());
        when(officialPlaceRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace(createKoreanCandidate(), "ko", new CallTrace());

        assertThat(resolvedPlace).isPresent();
        OfficialPlaceView view = resolvedPlace.get().officialPlaceView();
        assertThat(view.title()).isEqualTo("경복궁");
        assertThat(view.address()).isEqualTo("서울 종로구 사직로 161");
        assertThat(view.latitude()).isEqualTo(37.5796);
        assertThat(view.availableLanguages()).containsExactly("ko");
        // 색인에 없는 값은 지어내지 않음
        assertThat(view.operatingHours()).isNull();
        assertThat(view.missingLanguages()).isEmpty();
        assertThat(view.sourceFetchedAt()).isNull();
        assertThat(resolvedPlace.get().officialPlace().getTitleKo()).isEqualTo("경복궁");
    }

    // 저장값이 있으면 색인보다 저장값 우선
    @Test
    void prefersStaleCacheOverIndexedCandidate() throws Exception {
        when(visitSeoulMcpClient.fetchContentDetail(any(), any(), any())).thenReturn(Optional.empty());
        when(officialPlaceRepository.findByBaseId("000072")).thenReturn(Optional.of(createStalePlace()));

        Optional<ResolvedOfficialPlace> resolvedPlace =
                officialPlaceService.resolveOfficialPlace(createKoreanCandidate(), "ko", new CallTrace());

        assertThat(resolvedPlace.orElseThrow().officialPlaceView().availableLanguages()).containsExactly("ko", "en");
    }

    private OfficialCandidate createKoreanCandidate() {
        return new OfficialCandidate(
                "KOP000072", "ko", "attraction", "경복궁", "조선의 법궁", "서울 종로구 사직로 161", 37.5796, 126.977);
    }

    // 3일 전에 저장된 한국어판 캐시
    private OfficialPlace createStalePlace() throws Exception {
        JsonNode koreanDetail = objectMapper.readTree(KOREAN_DETAIL_JSON);
        OfficialPlace officialPlace = OfficialPlace.create("000072");
        officialPlace.applyDetail(
                OfficialPlaceView.fromDetail(koreanDetail), "attraction", "경복궁", null,
                objectMapper.writeValueAsString(objectMapper.createObjectNode().set("ko", koreanDetail)));
        ReflectionTestUtils.setField(officialPlace, "cachedAt", Instant.now().minusSeconds(3 * 24 * 3600));
        return officialPlace;
    }
}

    
    @Nested
    class McpResponseParserTest {

    private final McpResponseParser mcpResponseParser = new McpResponseParser(new ObjectMapper());

    @Test
    void readsStructuredContent() {
        String responseBody = """
                {"jsonrpc":"2.0","id":1,"result":{"structuredContent":{"status":"official","places":[{"id":"tour-132183"}]},"isError":false}}
                """;

        JsonNode content = mcpResponseParser.parseStructuredContent(responseBody);

        assertThat(content.path("places").get(0).path("id").asText()).isEqualTo("tour-132183");
    }

    // 다시 불러도 같은 결과인 오류는 재시도하지 않음
    @Test
    void marksNotFoundAsNotRetryable() {
        String responseBody = """
                {"result":{"content":[{"type":"text","text":"Error executing tool get_place: NOT_FOUND: no place"}],"isError":true}}
                """;

        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(responseBody))
                .isInstanceOfSatisfying(McpResponseException.class, exception ->
                        assertThat(exception.isRetryable()).isFalse());
    }

    @Test
    void marksInternalToolErrorAndRpcErrorAsRetryable() {
        String toolErrorBody = """
                {"result":{"content":[{"type":"text","text":"Error executing tool get_place: INTERNAL: boom"}],"isError":true}}
                """;
        String rpcErrorBody = "{\"error\":{\"code\":-32601,\"message\":\"Method not found\"}}";

        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(toolErrorBody))
                .isInstanceOfSatisfying(McpResponseException.class, exception ->
                        assertThat(exception.isRetryable()).isTrue());
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(rpcErrorBody))
                .hasMessageContaining("Method not found");
    }

    @Test
    void throwsForBlankOrBrokenBody() {
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent(" "))
                .isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent("{broken"))
                .isInstanceOf(McpResponseException.class);
        assertThatThrownBy(() -> mcpResponseParser.parseStructuredContent("{\"result\":{}}"))
                .isInstanceOf(McpResponseException.class);
    }
}

    
    @Nested
    class OfficialPlaceViewTest {

    @Test
    void mapsDetailAndCalculatesMissingLanguages() throws Exception {
        JsonNode detail = new ObjectMapper().readTree("""
                {"id":"ENP031927","baseId":"031927","title":"Gamkkotdang","summary":"A hanok cafe",
                 "location":{"address":"38, Donhwamun-ro 11da-gil","lat":37.5737976,"lng":126.9900835,
                             "subwayInfo":"Jongno 3-ga Station Exit 4"},
                 "operating":{"hours":"Daily 10:30 KST - 22:00 KST"},
                 "langCids":{"ko":"KOP031927","en":"ENP031927","ja":"JPP031927","zh-CN":"CNP031927",
                             "zh-TW":"TCP031927","ru":"RUP031927"},
                 "fetchedAt":"2026-08-16T20:03:06.854Z"}
                """);

        OfficialPlaceView officialPlaceView = OfficialPlaceView.fromDetail(detail);

        assertThat(officialPlaceView.baseId()).isEqualTo("031927");
        assertThat(officialPlaceView.operatingHours()).isEqualTo("Daily 10:30 KST - 22:00 KST");
        assertThat(officialPlaceView.availableLanguages()).containsExactly("ko", "en", "ja", "zh-CN", "zh-TW", "ru");
        assertThat(officialPlaceView.missingLanguages()).containsExactly("es", "fr", "de");
        assertThat(officialPlaceView.sourceFetchedAt()).hasToString("2026-08-17T05:03:06+09:00");
        assertThat(officialPlaceView.hasCoordinates()).isTrue();
    }

    @Test
    void leavesMissingFieldsNull() throws Exception {
        OfficialPlaceView officialPlaceView =
                OfficialPlaceView.fromDetail(new ObjectMapper().readTree("{\"id\":\"KOP1\",\"baseId\":\"1\"}"));

        assertThat(officialPlaceView.address()).isNull();
        assertThat(officialPlaceView.operatingHours()).isNull();
        assertThat(officialPlaceView.hasCoordinates()).isFalse();
        assertThat(officialPlaceView.missingLanguages()).hasSize(9);
    }
}

    
    @Nested
    class OfficialTextCleanerTest {

    @Test
    void removesEmphasisAsterisks() {
        assertThat(OfficialTextCleaner.clean("Daily 10:30 - 22:00 *Closed Sundays*"))
                .isEqualTo("Daily 10:30 - 22:00 Closed Sundays");
        assertThat(OfficialTextCleaner.clean("**매주 월요일** 휴무")).isEqualTo("매주 월요일 휴무");
    }

    @Test
    void collapsesRepeatedSpacesAndSpaceBeforeComma() {
        assertThat(OfficialTextCleaner.clean("Subway Line 1/ 3/ 5  Jongno 3-ga Station  Exit 4 ,    209m"))
                .isEqualTo("Subway Line 1/ 3/ 5 Jongno 3-ga Station Exit 4, 209m");
    }

    @Test
    void keepsLineBreaks() {
        assertThat(OfficialTextCleaner.clean("Mon - Fri  09:00 - 18:00  \n  *Sat*  10:00 - 15:00"))
                .isEqualTo("Mon - Fri 09:00 - 18:00\nSat 10:00 - 15:00");
    }

    @Test
    void keepsSingleAsteriskAndNull() {
        assertThat(OfficialTextCleaner.clean("5* hotel")).isEqualTo("5* hotel");
        assertThat(OfficialTextCleaner.clean(null)).isNull();
    }

    @Test
    void appliesToOfficialDetailTextFields() throws Exception {
        OfficialPlaceView officialPlaceView = OfficialPlaceView.fromDetail(new ObjectMapper().readTree("""
                {"id":"ENP1","baseId":"1","title":"Gamkkotdang",
                 "location":{"subwayInfo":"Line 3  Anguk Station  Exit 4 ,    209m"},
                 "operating":{"hours":"Daily 10:30 - 22:00 *Closed Sundays*"}}
                """));

        assertThat(officialPlaceView.subwayInfo()).isEqualTo("Line 3 Anguk Station Exit 4, 209m");
        assertThat(officialPlaceView.operatingHours()).isEqualTo("Daily 10:30 - 22:00 Closed Sundays");
    }
}

    
    @Nested
    class VisitSeoulLanguagesTest {

    @Test
    void findsSupportedLanguageIgnoringCaseAndSpaces() {
        assertThat(VisitSeoulLanguages.findSupportedLanguage(" zh-cn ")).contains("zh-CN");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("ZH-tw")).contains("zh-TW");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("RU")).contains("ru");
        assertThat(VisitSeoulLanguages.findSupportedLanguage("ms")).isEmpty();
        assertThat(VisitSeoulLanguages.findSupportedLanguage(null)).isEmpty();
    }

    @Test
    void sendsEnglishToDataServerWhenLanguageIsUnsupported() {
        assertThat(VisitSeoulLanguages.toDataServerLanguage("ja")).isEqualTo("ja");
        assertThat(VisitSeoulLanguages.toDataServerLanguage("ko")).isEqualTo("ko");
        assertThat(VisitSeoulLanguages.toDataServerLanguage("xx")).isEqualTo("en");
        assertThat(VisitSeoulLanguages.toDataServerLanguage(null)).isEqualTo("en");
    }

    @Test
    void namesEverySupportedLanguageForPrompts() {
        assertThat(VisitSeoulLanguages.ALL_LANGUAGES)
                .allSatisfy(language -> assertThat(VisitSeoulLanguages.toEnglishName(language)).isNotBlank());
        assertThat(VisitSeoulLanguages.toEnglishName("zh-TW")).isEqualTo("Traditional Chinese");
        assertThat(VisitSeoulLanguages.toEnglishName("unknown")).isEqualTo("English");
    }
}

    // 관리자 설정 도구: 인자 이름, 재시도 (update_setting은 이력이 두 번 남지 않게 1회만)
    @Nested
    class SettingToolCallTest {

    private static final String INTERNAL_ERROR_BODY = """
            {"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"INTERNAL: internal error"}],"isError":true}}
            """;

    @Test
    void sendsUpdateSettingOnceEvenWhenDataServerFails() throws Exception {
        try (RecordingDataServer dataServer = new RecordingDataServer(INTERNAL_ERROR_BODY)) {
            VisitSeoulMcpClient client = dataServer.createClient();

            assertThatThrownBy(() -> client.updateSetting("placeAreaJudgePrompt", "", "admin", null))
                    .isInstanceOf(McpResponseException.class)
                    .hasMessageContaining("INTERNAL:");
            assertThatThrownBy(client::listSettings).isInstanceOf(McpResponseException.class);

            assertThat(dataServer.requestBodies).hasSize(3);
            JsonNode updateCall = objectMapper.readTree(dataServer.requestBodies.get(0)).path("params");
            assertThat(updateCall.path("name").asText()).isEqualTo("update_setting");
            assertThat(updateCall.path("arguments").path("key").asText()).isEqualTo("placeAreaJudgePrompt");
            assertThat(updateCall.path("arguments").path("value").asText()).isEmpty();
            assertThat(updateCall.path("arguments").path("changedBy").asText()).isEqualTo("admin");
            assertThat(updateCall.path("arguments").has("reason")).isFalse();
            // list_settings는 1회 재시도
            assertThat(objectMapper.readTree(dataServer.requestBodies.get(2)).path("params").path("name").asText())
                    .isEqualTo("list_settings");
            assertThat(dataServer.authorizations).containsOnly("Bearer data-server-token");
        }
    }

    @Test
    void readsSettingHistoryWithKeyAndLimit() throws Exception {
        String historyBody = """
                {"jsonrpc":"2.0","id":1,"result":{"structuredContent":{"items":[{"key":"placeAreaJudgePrompt",
                 "oldValue":null,"newValue":"new","changedBy":"admin","reason":null,"changedAt":"2026-12-21T01:00:00.000Z"}]},
                 "isError":false}}
                """;
        try (RecordingDataServer dataServer = new RecordingDataServer(historyBody)) {
            JsonNode content = dataServer.createClient().fetchSettingHistory("placeAreaJudgePrompt", 20);

            assertThat(content.path("items").get(0).path("newValue").asText()).isEqualTo("new");
            JsonNode arguments = objectMapper.readTree(dataServer.requestBodies.get(0)).path("params").path("arguments");
            assertThat(arguments.path("key").asText()).isEqualTo("placeAreaJudgePrompt");
            assertThat(arguments.path("limit").asInt()).isEqualTo(20);
        }
    }
    }

    // 고정 응답을 돌려주고 요청 본문과 인증 헤더를 모으는 로컬 HTTP 서버
    private final class RecordingDataServer implements AutoCloseable {

        private final HttpServer httpServer;
        private final List<String> requestBodies = new CopyOnWriteArrayList<>();
        private final List<String> authorizations = new CopyOnWriteArrayList<>();

        private RecordingDataServer(String responseBody) throws Exception {
            httpServer = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            httpServer.createContext("/mcp", exchange -> {
                requestBodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                authorizations.add(exchange.getRequestHeaders().getFirst("Authorization"));
                byte[] responseBytes = responseBody.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, responseBytes.length);
                exchange.getResponseBody().write(responseBytes);
                exchange.close();
            });
            httpServer.start();
        }

        private VisitSeoulMcpClient createClient() {
            String endpointUrl = "http://127.0.0.1:" + httpServer.getAddress().getPort() + "/mcp";
            SeoulitProperties seoulitProperties = new SeoulitProperties(
                    null, null, null, new SeoulitProperties.VisitSeoul(endpointUrl, "data-server-token", 5),
                    null, null);
            return new VisitSeoulMcpClient(seoulitProperties, new McpResponseParser(objectMapper), mapper);
        }

        @Override
        public void close() {
            httpServer.stop(0);
        }
    }
}
