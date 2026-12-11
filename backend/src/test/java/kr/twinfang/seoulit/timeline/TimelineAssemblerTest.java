package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.extraction.VideoTextSanitizer;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmTaskSettings;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.ExistingPlace;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.NameMatch;
import kr.twinfang.seoulit.video.VideoUrlParser;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mock.env.MockEnvironment;

class TimelineAssemblerTest {

    private final TimelineAssembler timelineAssembler = new TimelineAssembler();

    private static ExtractedPlace place(String nameOriginal, String nameEn) {
        return new ExtractedPlace(
                nameOriginal, "", nameEn, PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.HIGH);
    }

    private static ExtractedPlace translatedPlace(String nameOriginal, String nameKo) {
        return new ExtractedPlace(
                nameOriginal, nameKo, "", PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.HIGH);
    }

    private static ExtractedPlace lowPlace(String nameOriginal) {
        return new ExtractedPlace(
                nameOriginal, "", "", PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.LOW);
    }

    private static AnalyzerSegment segment(double startSeconds, double endSeconds) {
        return new AnalyzerSegment(startSeconds, endSeconds, "", "image");
    }

    private static SegmentReading reading(String seenSummary, ExtractedPlace... places) {
        return new SegmentReading(seenSummary, List.of(), List.of(places), false);
    }

    @Test
    void mergesTheSamePlaceSeenInSeveralSegmentsIntoOnePlaceWithAppearances() {
        List<AnalyzerSegment> segments = List.of(segment(0, 1), segment(1, 2), segment(2, 3));
        List<SegmentReading> readings = List.of(
                reading("library", place("STARFIELD LIBRARY", "Starfield Library")),
                reading("library again", place("별마당도서관", "Starfield Library")),
                reading("street"));

        MergedTimeline merged = timelineAssembler.mergeReadings(segments, readings);

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances())
                .extracting(TimeRange::startSeconds, TimeRange::endSeconds)
                .containsExactly(org.assertj.core.groups.Tuple.tuple(0.0, 1.0), org.assertj.core.groups.Tuple.tuple(1.0, 2.0));
        assertThat(merged.segments().get(0).placeKeys()).containsExactly(merged.places().get(0).placeKey());
        assertThat(merged.segments().get(2).placeKeys()).isEmpty();
    }

    @Test
    void dropsPlacesWithoutAnyName() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("x", place("", "")))) ;

        assertThat(merged.places()).isEmpty();
    }

    @Test
    void dropsPlacesThatAreLowConfidenceInEverySegment() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("x", lowPlace("그 카페"))));

        assertThat(merged.places()).isEmpty();
        assertThat(merged.segments().get(0).placeKeys()).isEmpty();
    }

    @Test
    void keepsEveryAppearanceWhenOneSegmentReadsThePlaceClearly() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2)),
                List.of(reading("", lowPlace("블란서미술관")), reading("", place("블란서미술관", ""))));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances()).hasSize(2);
    }

    @Test
    void dropsNeighborhoodNames() {
        ExtractedPlace neighborhood = new ExtractedPlace(
                "Seongsu-dong", "", "", PlaceCategory.ATTRACTION, "Seongsu", "Seongsu-dong", ExtractionConfidence.HIGH);

        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("", neighborhood)));

        assertThat(merged.places()).isEmpty();
    }

    @Test
    void keepsSegmentTextsFromTheReading() {
        SegmentReading segmentReading = new SegmentReading("a market stall", List.of("광장시장"), List.of(), false);

        MergedTimeline merged = timelineAssembler.mergeReadings(List.of(segment(4, 5)), List.of(segmentReading));

        assertThat(merged.segments().get(0).seenSummary()).isEqualTo("a market stall");
        assertThat(merged.segments().get(0).visibleTexts()).containsExactly("광장시장");
        assertThat(merged.segments().get(0).startSeconds()).isEqualTo(4.0);
    }

    @Test
    void aFailedReadingLeavesAnEmptySegment() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), java.util.Collections.singletonList(null));

        assertThat(merged.segments()).hasSize(1);
        assertThat(merged.segments().get(0).placeKeys()).isEmpty();
        assertThat(merged.segments().get(0).seenSummary()).isEmpty();
    }

    @Test
    void mergesSpellingBranchAndGenericWordVariantsOfOneShop() {
        List<AnalyzerSegment> segments = List.of(segment(0, 1), segment(1, 2), segment(2, 3), segment(3, 4));
        List<SegmentReading> readings = List.of(
                reading("", place("ジュディマリー カフェ", "Judy Mary Cafe")),
                reading("", place("JuDy MaRy", "Judy Mary")),
                reading("", place("불란서미술관", ""), place("누데이크 성수점", "")),
                reading("", place("블란서미술관", ""), place("누데이크", "")));

        MergedTimeline merged = timelineAssembler.mergeReadings(segments, readings);

        assertThat(merged.places()).hasSize(3);
        assertThat(merged.places()).allSatisfy(mergedPlace -> assertThat(mergedPlace.appearances()).hasSize(2));
    }

    @Test
    void keepsDifferentPlacesWithSimilarShortOrExtendedNamesApart() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)),
                List.of(reading("", place("경복궁", ""), place("경복궁역", ""), place("창덕궁", ""))));

        assertThat(merged.places()).hasSize(3);
    }

    @Test
    void keepsPlacesApartWhenOnlyTheirTranslatedNamesCollide() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2)),
                List.of(
                        reading("", place("Bukchon Hanok Village", "Bukchon Hanok Village")),
                        reading("", place("Gahoe-dong Hanok Street", "Bukchon Hanok Village"),
                                place("Bukchon Hanuk Village", "Bukchon Hanok Village"))));

        assertThat(merged.places()).hasSize(2);
        assertThat(merged.places()).extracting(MergedTimeline.MergedPlace::placeKey).doesNotHaveDuplicates();
    }

    @Test
    void mergesARomanizedSignWithTheSameSignWrittenWithItsKoreanName() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2), segment(2, 3)),
                List.of(
                        reading("", translatedPlace("CHANGDEOGGUNG", "창덕궁")),
                        reading("", translatedPlace("CHANGDEOGGUNG 창덕궁", "창덕궁")),
                        reading("", translatedPlace("CHANGDEOKGUNG", "창덕궁"))));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances()).hasSize(3);
    }

    @Test
    void keepsPlacesApartWhenABilingualNameOnlySharesOnePart() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)),
                List.of(reading("",
                        translatedPlace("CHANGDEOKGUNG 창덕궁역", "창덕궁역"),
                        translatedPlace("CHANGDEOKGUNG", "창덕궁"),
                        translatedPlace("Onion 안국", "어니언"),
                        translatedPlace("Onion", "어니언"))));

        assertThat(merged.places()).hasSize(4);
    }

    @EnabledIfEnvironmentVariable(named = "TIMELINE_MEASURE_DIR", matches = ".+")
    @Nested
    class TimelineReadingMeasurementTest {

    private static final int READING_TIMEOUT_SECONDS = 60;
    private static final String DEFAULT_MODEL = "claude-sonnet-5-5";

    @Test
    void measureReadingOfSavedSegments() throws Exception {
        Path inputDirectory = Path.of(System.getenv("TIMELINE_MEASURE_DIR"));
        int runCount = Integer.parseInt(System.getenv().getOrDefault("TIMELINE_MEASURE_RUNS", "1"));
        int concurrency = Integer.parseInt(System.getenv().getOrDefault("TIMELINE_MEASURE_CONCURRENCY", "6"));
        TimelineSegmentReader reader = createReader(concurrency);
        TimelineAssembler assembler = new TimelineAssembler();
        List<Path> inputs;
        try (Stream<Path> files = Files.list(inputDirectory)) {
            inputs = files.filter(path -> path.toString().endsWith(".json")).sorted().toList();
        }
        for (Path input : inputs) {
            List<AnalyzerSegment> segments = readSegments(input);
            for (int run = 1; run <= runCount; run++) {
                CallTrace callTrace = new CallTrace();
                long startedAt = System.nanoTime();
                MergedTimeline timeline = assembler.mergeReadings(segments, reader.readAll(segments, "ko", callTrace));
                double seconds = (System.nanoTime() - startedAt) / 1e9;
                System.out.printf("MEASURE %s run=%d calls=%d failed=%d seconds=%.1f input=%d output=%d places=%s%n",
                        input.getFileName(), run, segments.size(),
                        callTrace.findAll().stream().filter(record -> !record.isSuccess()).count(), seconds,
                        sumTokens(callTrace, CallRecord::inputTokens), sumTokens(callTrace, CallRecord::outputTokens),
                        timeline.places().stream()
                                .map(place -> place.extractedPlace().nameOriginal() + "/"
                                        + place.extractedPlace().nameKo() + "(" + place.appearances().size() + ")")
                                .toList());
            }
        }
    }

    private int sumTokens(CallTrace callTrace, java.util.function.Function<CallRecord, Integer> tokens) {
        return callTrace.findAll().stream().map(tokens).filter(count -> count != null).mapToInt(Integer::intValue).sum();
    }

    private List<AnalyzerSegment> readSegments(Path input) throws Exception {
        List<AnalyzerSegment> segments = new ArrayList<>();
        for (JsonNode node : new ObjectMapper().readTree(input.toFile()).get("segments")) {
            JsonNode image = node.has("imageBase64") ? node.get("imageBase64") : node.get("thumbnailBase64");
            segments.add(new AnalyzerSegment(node.get("startSeconds").asDouble(), node.get("endSeconds").asDouble(),
                    node.get("speechText").asText(), image.asText()));
        }
        return segments;
    }

    @SuppressWarnings("unchecked")
    private TimelineSegmentReader createReader(int concurrency) {
        AnthropicClient anthropicClient = AnthropicOkHttpClient.builder()
                .apiKey(System.getenv("LLM_API_KEY"))
                .timeout(Duration.ofSeconds(READING_TIMEOUT_SECONDS))
                // 운영 설정과 같게 SDK 재시도 끔
                .maxRetries(0)
                .build();
        ObjectProvider<AnthropicClient> clientProvider = mock(ObjectProvider.class);
        when(clientProvider.getIfAvailable()).thenReturn(anthropicClient);
        MockEnvironment environment = new MockEnvironment()
                .withProperty("LLM_MODEL_TIMELINE", System.getenv().getOrDefault("LLM_MODEL", DEFAULT_MODEL));
        ClaudeClient claudeClient = new ClaudeClient(
                clientProvider, mock(SeoulitProperties.class),
                new LlmTaskSettings(environment, mock(SeoulitExpansionProperties.class, RETURNS_DEEP_STUBS)));
        TimelineProperties timelineProperties = mock(TimelineProperties.class);
        when(timelineProperties.readingConcurrency()).thenReturn(concurrency);
        return new TimelineSegmentReader(
                claudeClient, new VideoTextSanitizer(), timelineProperties, new PromptTemplateLoader());
    }
}

    
    @Nested
    class TimelineResponseBuilderTest {

    private final TimelineResponseBuilder responseBuilder = new TimelineResponseBuilder();

    private static ExtractedPlace place(String name) {
        return new ExtractedPlace(name, "", "", PlaceCategory.ATTRACTION, "", name, ExtractionConfidence.HIGH);
    }

    private static OfficialPlaceView officialView(String baseId, String title) {
        return new OfficialPlaceView(
                "cid-" + baseId, baseId, title, "", "addr", "", "", 37.5, 127.0, List.of(), List.of(), null, null);
    }

    private static MergedSegment segment(double start, double end, String... placeKeys) {
        return new MergedSegment(start, end, "", "", List.of(), List.of(placeKeys), "img");
    }

    @Test
    void placesResolvedToTheSameOfficialPlaceAreMergedAndSegmentsFollowTheNewKey() {
        MergedTimeline merged = new MergedTimeline(
                List.of(segment(0, 1, "name:a"), segment(1, 2, "name:b")),
                List.of(
                        new MergedPlace("name:a", place("Changdeokgung"), List.of(new TimeRange(0, 1))),
                        new MergedPlace("name:b", place("창덕궁"), List.of(new TimeRange(1, 2)))));
        List<OfficialPlaceView> officialViews = List.of(officialView("B1", "창덕궁"), officialView("B1", "창덕궁"));

        TimelineResponse response = responseBuilder.build(merged, officialViews, java.util.Collections.nCopies(2, null), "vid", "https://u", "t", 2.0, 10, null);

        assertThat(response.places()).hasSize(1);
        TimelineResponse.Place mergedPlace = response.places().get(0);
        assertThat(mergedPlace.placeKey()).isEqualTo("official:B1");
        assertThat(mergedPlace.matchStatus()).isEqualTo(MatchStatus.MATCHED);
        assertThat(mergedPlace.displayName()).isEqualTo("창덕궁");
        assertThat(mergedPlace.appearances()).hasSize(2);
        assertThat(response.segments().get(1).placeKeys()).containsExactly("official:B1");
    }

    @Test
    void unmatchedPlaceKeepsItsNameAndIsMarkedUnverified() {
        MergedTimeline merged = new MergedTimeline(
                List.of(segment(0, 1, "name:x")),
                List.of(new MergedPlace("name:x", place("Some Cafe"), List.of(new TimeRange(0, 1)))));

        TimelineResponse response = responseBuilder.build(
                merged, java.util.Collections.singletonList(null), java.util.Collections.singletonList(null), "vid", "https://u", "t", 1.0, 5, null);

        assertThat(response.places().get(0).matchStatus()).isEqualTo(MatchStatus.UNVERIFIED);
        assertThat(response.places().get(0).displayName()).isEqualTo("Some Cafe");
        assertThat(response.places().get(0).official()).isNull();
    }
}

    
    @Nested
    class TimelinePlaceMergerTest {

    private final TimelinePlaceMerger merger = new TimelinePlaceMerger();

    private static MergedPlace place(String key, String nameOriginal, String nameEn, double start) {
        return new MergedPlace(
                key,
                new ExtractedPlace(nameOriginal, "", nameEn, PlaceCategory.ATTRACTION, "", "",
                        ExtractionConfidence.HIGH),
                List.of(new TimeRange(start, start + 1)));
    }

    @Test
    void placeWithAnyMatchingNameJoinsTheExistingCard() {
        MergedTimeline timeline = new MergedTimeline(List.of(), List.of(
                place("name:gwangjangmarket", "광장시장", "Gwangjang Market", 0),
                place("name:newcafe", "New Cafe", "", 1)));

        NameMatch nameMatch = merger.matchByName(timeline,
                List.of(new ExistingPlace(31L, java.util.Arrays.asList("gwangjang  market", null), null)));

        assertThat(nameMatch.existingIdByKey()).containsExactly(Map.entry("name:gwangjangmarket", 31L));
        assertThat(nameMatch.newPlaces()).extracting(MergedPlace::placeKey).containsExactly("name:newcafe");
        // 빈 근거는 이름으로 채움 (저장 칸이 필수)
        assertThat(nameMatch.newPlaces().get(0).extractedPlace().evidence()).isEqualTo("New Cafe");
    }

    @Test
    void appearancesOfKeysPointingToOneCardAreJoinedInTimeOrder() {
        MergedTimeline timeline = new MergedTimeline(
                List.of(new MergedSegment(0, 1, "", "", List.of(), List.of("name:b", "name:a"), "image")),
                List.of(place("name:a", "A", "", 5), place("name:b", "B", "", 0)));

        VideoTimeline videoTimeline = merger.buildTimeline(
                timeline, Map.of("name:a", 7L, "name:b", 7L), Set.of(7L), 6, java.util.List.of("/api/scene-images/x/0"));

        assertThat(videoTimeline.places()).hasSize(1);
        assertThat(videoTimeline.places().get(0).appearances())
                .extracting(TimeRange::startSeconds).containsExactly(0.0, 5.0);
        assertThat(videoTimeline.places().get(0).isFoundInVideo()).isTrue();
        assertThat(videoTimeline.segments().get(0).placeMentionIds()).containsExactly(7L);
        assertThat(videoTimeline.withoutThumbnails().segments().get(0).thumbnailBase64()).isNull();
    }
}

    
    @Nested
    class TimelineCacheServiceTest {

    private final TimelineService timelineService = mock(TimelineService.class);
    private final TimelineCacheRepository repository = mock(TimelineCacheRepository.class);
    private final TimelineCacheService timelineCacheService = new TimelineCacheService(
            timelineService, repository, new AnalysisCostLimiter(Clock.systemUTC(), 10, 10), new VideoUrlParser(),
            new ObjectMapper(), ExpansionPropertiesFixture.create());

    @Test
    void savedResultIsReturnedWithoutCallingTheAnalyzerAgain() {
        TimelineRequest request = new TimelineRequest("https://www.youtube.com/shorts/abcdefghijk", "en");
        when(timelineService.analyze(any())).thenReturn(new TimelineResponse(
                new TimelineResponse.Video("abcdefghijk", "url", "title", 10), List.of(),
                List.of(new TimelineResponse.Place("key", "name", "name", "CAFE", "", "HIGH", MatchStatus.MATCHED,
                        null, List.of(), null)),
                5));
        timelineCacheService.analyze(request, "client");
        ArgumentCaptor<TimelineCacheEntry> savedEntry = ArgumentCaptor.forClass(TimelineCacheEntry.class);
        verify(repository).save(savedEntry.capture());
        when(repository.findById("abcdefghijk:en")).thenReturn(Optional.of(savedEntry.getValue()));

        timelineCacheService.analyze(request, "client");

        verify(timelineService, times(1)).analyze(any());
    }
}
}
