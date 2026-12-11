package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.CollectionFunnelCalculator.FunnelMention;
import kr.twinfang.seoulit.dashboard.ReportSummaryService.WeeklySummary;
import kr.twinfang.seoulit.dashboard.WeeklyInsightAggregator.WeeklyInsightSummary;
import kr.twinfang.seoulit.dashboard.WeeklyPlaceAggregator.WeeklyPlaceAggregation;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.EvidenceVideo;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.LanguageGap;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.MissingPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.ProcessingSummary;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopFood;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopTheme;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.VideoCounts;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.FoundVideo;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchCall;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchHit;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class WeeklyPlaceAggregatorTest {

    private static final long VIEW_COUNT = 1_000L;
    private static final double TRAVELER_SUBMITTED_BONUS = 3.0;

    private final WeeklyPlaceAggregator weeklyPlaceAggregator =
            new WeeklyPlaceAggregator(new InterestScoreCalculator(new SeoulitProperties(
                    null, null, null, null,
                    new SeoulitProperties.InterestScore(1.0, 0.5, 0.5, TRAVELER_SUBMITTED_BONUS), null)));
    private long nextMentionId = 1L;

    @Test
    void countsSameVideoAndPlaceOnceWhenVideoWasAnalyzedTwice() {
        Video video = createVideo(1L);
        List<PlaceMention> placeMentions =
                List.of(createMention(video, "Gamkkotdang", false), createMention(video, "Gamkkotdang", false));

        TopPlace topPlace = weeklyPlaceAggregator.aggregatePlaces(placeMentions).rankedPlaces().get(0);

        assertThat(topPlace.videoCount()).isEqualTo(1);
        assertThat(topPlace.evidenceVideos()).hasSize(1);
        assertThat(topPlace.interestScore()).isCloseTo(Math.log1p(VIEW_COUNT), within(0.05));
    }

    @Test
    void excludesPairFromScoreWhenAnyDuplicateMentionIsMarked() {
        Video markedVideo = createVideo(1L);
        Video otherVideo = createVideo(2L);
        List<PlaceMention> placeMentions = List.of(
                createMention(markedVideo, "Gamkkotdang", true),
                createMention(markedVideo, "Gamkkotdang", false),
                createMention(otherVideo, "Gamkkotdang", false));

        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(placeMentions);

        TopPlace topPlace = placeAggregation.rankedPlaces().get(0);
        assertThat(topPlace.videoCount()).isEqualTo(1);
        assertThat(topPlace.interestScore()).isCloseTo(Math.log1p(VIEW_COUNT), within(0.05));
        assertThat(topPlace.evidenceVideos()).extracting(EvidenceVideo::isMarkedMismatch).containsExactly(true, false);
        assertThat(topPlace.evidenceVideos()).allSatisfy(
                evidenceVideo -> assertThat(evidenceVideo.analyzedAt()).isNotNull());
        assertThat(placeAggregation.mismatchMarkedPlaces()).isEmpty();
    }

    @Test
    void movesPlaceToMismatchMarkedListWhenEveryPairIsMarked() {
        List<PlaceMention> placeMentions = List.of(
                createMention(createVideo(1L), "Wrong Place", true),
                createMention(createVideo(2L), "Gamkkotdang", false));

        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(placeMentions);

        assertThat(placeAggregation.rankedPlaces()).extracting(TopPlace::displayName).containsExactly("Gamkkotdang");
        assertThat(placeAggregation.rankedPlaces().get(0).rank()).isEqualTo(1);
        assertThat(placeAggregation.mismatchMarkedPlaces()).hasSize(1);
        assertThat(placeAggregation.mismatchMarkedPlaces().get(0).displayName()).isEqualTo("Wrong Place");
        assertThat(placeAggregation.mismatchMarkedPlaces().get(0).evidenceVideos())
                .extracting(EvidenceVideo::isMarkedMismatch)
                .containsExactly(true);
    }

    @Test
    void addsTravelerBonusOncePerPair() {
        Video video = createVideo(1L);
        PlaceMention submittedMention = createMention(video, "Gamkkotdang", false, true);
        PlaceMention collectedMention = createMention(video, "Gamkkotdang", false, false);

        TopPlace topPlace = weeklyPlaceAggregator
                .aggregatePlaces(List.of(collectedMention, submittedMention))
                .rankedPlaces()
                .get(0);

        assertThat(topPlace.submittedCount()).isEqualTo(1);
        assertThat(topPlace.interestScore())
                .isCloseTo(Math.log1p(VIEW_COUNT) + TRAVELER_SUBMITTED_BONUS, within(0.05));
    }

    // 집계 키가 이름으로 남아 있어도 공식 장소와 대조된 언급이 있으면 비짓서울에 있는 곳
    @Test
    void marksNameKeyedPlaceAsInVisitSeoulWhenMentionIsMatched() {
        PlaceMention mention = createNamedMention(createVideo(1L), "Changdeokgung Palace", "창덕궁", mock(OfficialPlace.class));
        ReflectionTestUtils.setField(mention, "placeKey", "name:changdeokgungpalace");

        TopPlace topPlace = weeklyPlaceAggregator.aggregatePlaces(List.of(mention)).rankedPlaces().get(0);

        assertThat(topPlace.isInVisitSeoul()).isTrue();
    }

    // 미대조 묶음끼리: 영어 이름이 달라도 한국어 이름이 같으면 한 곳
    @Test
    void mergesUnmatchedGroupsWhenKoreanNameIsEqual() {
        PlaceMention firstMention =
                createNamedMention(createVideo(1L), "Seongsu-dong Cafe Street", "성수동 카페거리", null);
        PlaceMention secondMention = createNamedMention(createVideo(2L), "Seongsu Cafe Street", "성수동 카페거리", null);
        assertThat(firstMention.getPlaceKey()).isNotEqualTo(secondMention.getPlaceKey());

        WeeklyPlaceAggregation placeAggregation =
                weeklyPlaceAggregator.aggregatePlaces(List.of(firstMention, secondMention));

        assertThat(placeAggregation.rankedPlaces()).hasSize(1);
        TopPlace mergedPlace = placeAggregation.rankedPlaces().get(0);
        assertThat(mergedPlace.placeKey()).isEqualTo(firstMention.getPlaceKey());
        assertThat(mergedPlace.videoCount()).isEqualTo(2);
        assertThat(mergedPlace.isInVisitSeoul()).isFalse();
        // 저장된 집계 키는 그대로
        assertThat(secondMention.getPlaceKey()).isEqualTo("name:seongsucafestreet");
    }

    // 미대조 이름이 같은 주에 대조된 공식 장소 제목과 같으면 그 곳의 근거로 (찾지 못한 곳에 안 나옴)
    @Test
    void foldsUnmatchedMentionIntoMatchedOfficialPlaceWithSameTitle() {
        OfficialPlace officialPlace = OfficialPlace.create("000123");
        ReflectionTestUtils.setField(officialPlace, "titleKo", "N서울타워");
        ReflectionTestUtils.setField(officialPlace, "titleEn", "N Seoul Tower");
        PlaceMention matchedMention = createNamedMention(createVideo(1L), "N Seoul Tower", "N서울타워", officialPlace);
        PlaceMention unmatchedMention = createNamedMention(createVideo(2L), "N Seoul Tower", "남산타워", null);
        PlaceMention otherMention = createNamedMention(createVideo(3L), "Insadong", "인사동", null);

        WeeklyPlaceAggregation placeAggregation =
                weeklyPlaceAggregator.aggregatePlaces(List.of(unmatchedMention, otherMention, matchedMention));

        assertThat(placeAggregation.rankedPlaces()).extracting(TopPlace::placeKey)
                .containsExactlyInAnyOrder("official:000123", "name:insadong");
        TopPlace officialTopPlace = placeAggregation.rankedPlaces().stream()
                .filter(TopPlace::isInVisitSeoul)
                .findFirst()
                .orElseThrow();
        assertThat(officialTopPlace.displayName()).isEqualTo("N서울타워");
        assertThat(officialTopPlace.videoCount()).isEqualTo(2);
        assertThat(officialTopPlace.evidenceVideos()).extracting(EvidenceVideo::isMatchedInVideo)
                .containsExactly(true, false);
    }

    private PlaceMention createNamedMention(Video video, String nameEn, String nameKo, OfficialPlace officialPlace) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        PlaceMention placeMention = PlaceMention.create(
                analysis,
                new ExtractedPlace(nameEn, nameKo, nameEn, PlaceCategory.ATTRACTION, "", "evidence",
                        ExtractionConfidence.HIGH),
                officialPlace);
        ReflectionTestUtils.setField(placeMention, "id", nextMentionId++);
        return placeMention;
    }

    private Video createVideo(long videoId) {
        Video video = Video.create(
                new CollectedVideo(
                        VideoPlatform.YOUTUBE, "video-" + videoId, null, "Title " + videoId, "channel", null, "en",
                        VIEW_COUNT, null, null, null, true, ""),
                VideoSource.COLLECTED);
        ReflectionTestUtils.setField(video, "id", videoId);
        return video;
    }

    private PlaceMention createMention(Video video, String placeName, boolean isMarkedMismatch) {
        return createMention(video, placeName, isMarkedMismatch, false);
    }

    private PlaceMention createMention(
            Video video, String placeName, boolean isMarkedMismatch, boolean isSubmittedByTraveler) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, isSubmittedByTraveler, 0, null, null);
        PlaceMention placeMention = PlaceMention.create(
                analysis,
                new ExtractedPlace(
                        placeName, "", placeName, PlaceCategory.RESTAURANT, "", "evidence", ExtractionConfidence.HIGH),
                null);
        ReflectionTestUtils.setField(placeMention, "id", nextMentionId++);
        placeMention.markMismatch(isMarkedMismatch);
        return placeMention;
    }

    
    @Nested
    class DashboardExpansionTest {

    private final ProcessingSummaryCalculator processingSummaryCalculator =
            new ProcessingSummaryCalculator(ExpansionPropertiesFixture.create());

    // 비용 = 63,000 × 4.0/100만 + 9,000 × 20.0/100만 = 0.252 + 0.18 = 0.432
    @Test
    void calculatesCostFromTokensAndConfiguredPrices() {
        ProcessingSummary processingSummary = processingSummaryCalculator.calculate(18, 79_200, 63_000, 9_000);

        assertThat(processingSummary.averageSecondsPerVideo()).isEqualTo(4.4);
        assertThat(processingSummary.estimatedCostUsd()).isEqualTo(0.43);
        assertThat(processingSummary.estimatedCostUsdPerVideo()).isEqualTo(0.024);
        assertThat(processingSummary.manualMinutesPerVideoAssumption()).isEqualTo(3);
        assertThat(processingSummary.estimatedManualMinutesSaved()).isEqualTo(54);
    }

    @Test
    void returnsZeroAveragesWhenNoVideoWasAnalyzed() {
        ProcessingSummary processingSummary = processingSummaryCalculator.calculate(0, 0, 0, 0);

        assertThat(processingSummary.averageSecondsPerVideo()).isZero();
        assertThat(processingSummary.estimatedCostUsdPerVideo()).isZero();
        assertThat(processingSummary.estimatedManualMinutesSaved()).isZero();
    }

    @Test
    void countsThemesAndFoodsOncePerVideo() {
        Map<Long, String> insightJsonByVideoId = new LinkedHashMap<>();
        insightJsonByVideoId.put(1L, """
                {"summary":null,"themes":["Cafe Hopping","cafe hopping","palace"],"hashtags":[],
                 "foods":[{"name":"egg tart","placeName":"Gamkkotdang"}],"tips":[]}""");
        insightJsonByVideoId.put(2L, """
                {"summary":"x","themes":["cafe hopping"],"hashtags":[],
                 "foods":[{"name":"Egg Tart","placeName":null},{"name":"tteokbokki","placeName":null}],"tips":[]}""");
        insightJsonByVideoId.put(3L, "not json");

        WeeklyInsightSummary insightSummary =
                new WeeklyInsightAggregator(new ObjectMapper()).aggregateInsights(insightJsonByVideoId);

        assertThat(insightSummary.topThemes()).containsExactly(new TopTheme("cafe hopping", 2), new TopTheme("palace", 1));
        assertThat(insightSummary.topFoods()).containsExactly(new TopFood("egg tart", 2), new TopFood("tteokbokki", 1));
    }

    // S7 Claude 실패 > 숫자로 만든 고정 문형 요약, isTemplateSummary = true
    @Test
    void buildsTemplateSummaryWhenLlmSummaryFails() {
        WeeklyReportService weeklyReportService = mock(WeeklyReportService.class);
        ClaudeClient claudeClient = mock(ClaudeClient.class);
        when(weeklyReportService.buildWeeklyReport(any())).thenReturn(createWeeklyReport());
        when(claudeClient.requestStructuredOutput(any(), any())).thenThrow(new SeoulitException(ErrorCode.LLM_FAILED));
        ReportSummaryService reportSummaryService = new ReportSummaryService(
                weeklyReportService, claudeClient, mock(CallLogRecorder.class), new ObjectMapper(),
                new TemplateSummaryBuilder(), new PromptTemplateLoader());

        WeeklySummary weeklySummary = reportSummaryService.summarizeWeeklyReport(null);

        assertThat(weeklySummary.isTemplateSummary()).isTrue();
        assertThat(weeklySummary.summaryLines()).containsExactly(
                "이번 주에 영상 14개를 분석했습니다(영어 8개, 일본어 6개).",
                "관심점수 상위 장소는 감꽃당, 경복궁 순이며, 1위 관심점수는 27.4입니다.",
                "자동 대조에서 찾지 못한 곳은 1곳입니다(예: 성수 카페거리).",
                "관심이 높은데 언어판이 빈 곳은 1곳입니다(예: 감꽃당 - 말레이어).");
    }

    private WeeklyReportResponse createWeeklyReport() {
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        videoCountByLanguage.put("en", 8);
        videoCountByLanguage.put("ja", 6);
        return new WeeklyReportResponse(
                LocalDate.parse("2026-11-23"), LocalDate.parse("2026-11-29"),
                new VideoCounts(14, 12, 2, videoCountByLanguage), null, "formula",
                List.of(createTopPlace(1, "감꽃당", 27.4), createTopPlace(2, "경복궁", 20.1)),
                List.of(new MissingPlace("name:seongsu", "성수 카페거리", 11.2, 1)),
                List.of(new LanguageGap("official:031927", "감꽃당", 27.4, List.of("ms"))),
                List.of(), List.of(), List.of(), processingSummaryCalculator.calculate(14, 100_000, 50_000, 7_000),
                new WeeklyReportResponse.CollectionFunnel(0, 0, 0, 0));
    }

    private TopPlace createTopPlace(int rank, String displayName, double interestScore) {
        return new TopPlace(
                rank, "official:" + rank, displayName, "restaurant", interestScore, 3, 1, Map.of("en", 1.0), true,
                List.of(), List.of());
    }
}

    
    @Nested
    class YouTubeCollectionPlannerTest {

    @Test
    void plansSearchCallsRoundRobinAcrossLanguagesWithinCallLimit() {
        Map<String, List<String>> queriesByLanguage = new LinkedHashMap<>();
        queriesByLanguage.put("en", List.of("Seoul travel", "Seoul cafe", "Seoul food"));
        queriesByLanguage.put("ja", List.of("ソウル 旅行"));
        queriesByLanguage.put("zh", List.of("首尔 旅行", "首尔 咖啡"));

        List<SearchCall> searchCalls = YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 5);

        assertThat(searchCalls).containsExactly(
                new SearchCall("en", "Seoul travel"),
                new SearchCall("ja", "ソウル 旅行"),
                new SearchCall("zh", "首尔 旅行"),
                new SearchCall("en", "Seoul cafe"),
                new SearchCall("zh", "首尔 咖啡"));
        assertThat(YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 0)).isEmpty();
        assertThat(YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 100)).hasSize(6);
    }

    @Test
    void removesDuplicateVideosAcrossQueriesAndLanguages() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("a", "b")),
                new SearchHit("en", "Seoul cafe", List.of("b", "c")),
                new SearchHit("ja", "ソウル 旅行", List.of("a", "d")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 10, 30);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("a", "b", "c", "d");
        // 먼저 찾은 검색어가 그 영상의 검색어
        assertThat(foundVideos).extracting(FoundVideo::query)
                .containsExactly("Seoul travel", "Seoul cafe", "Seoul cafe", "ソウル 旅行");
    }

    @Test
    void interleavesQueriesOfOneLanguageBeforeApplyingLanguageCap() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("t1", "t2", "t3")),
                new SearchHit("en", "Seoul cafe", List.of("c1", "c2", "c3")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 4, 30);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("t1", "c1", "t2", "c2");
    }

    @Test
    void appliesPerLanguageCapAndTotalCap() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("e1", "e2", "e3")),
                new SearchHit("ja", "ソウル 旅行", List.of("j1", "j2", "j3")),
                new SearchHit("zh", "首尔 旅行", List.of("z1", "z2", "z3")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 2, 5);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("e1", "e2", "j1", "j2", "z1");
    }

    @Test
    void countsSelectedVideosByQueryIncludingQueriesWithNoVideo() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("a", "b")),
                new SearchHit("en", "Seoul cafe", List.of("a")),
                new SearchHit("ja", "ソウル 旅行", List.of()));
        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 10, 30);

        Map<String, Integer> videoCountByQuery = YouTubeCollectionPlanner.countVideosByQuery(searchHits, foundVideos);

        assertThat(videoCountByQuery).containsExactly(
                Map.entry("Seoul travel", 2), Map.entry("Seoul cafe", 0), Map.entry("ソウル 旅行", 0));
    }
}

    
    @Nested
    class InterestScoreCalculatorTest {

    private final InterestScoreCalculator interestScoreCalculator = new InterestScoreCalculator(new SeoulitProperties(
            null, null, null, null, new SeoulitProperties.InterestScore(1.0, 0.5, 0.5, 3.0), null));

    @Test
    void calculatesScoreFromPublicMetrics() {
        double expectedScore = Math.log(1 + 120_000) + 0.5 * Math.log(1 + 8_000) + 0.5 * Math.log(1 + 300);

        assertThat(interestScoreCalculator.calculateVideoScore(120_000L, 8_000L, 300L, false))
                .isCloseTo(expectedScore, within(1e-9));
    }

    @Test
    void addsBonusForTravelerSubmittedVideo() {
        double collectedScore = interestScoreCalculator.calculateVideoScore(1_000L, 10L, 1L, false);
        double submittedScore = interestScoreCalculator.calculateVideoScore(1_000L, 10L, 1L, true);

        assertThat(submittedScore - collectedScore).isCloseTo(3.0, within(1e-9));
    }

    @Test
    void treatsMissingOrNegativeMetricsAsZero() {
        assertThat(interestScoreCalculator.calculateVideoScore(null, null, null, false)).isZero();
        assertThat(interestScoreCalculator.calculateVideoScore(-5L, 0L, null, true)).isEqualTo(3.0);
    }

    @Test
    void describesFormulaWithCurrentWeights() {
        assertThat(interestScoreCalculator.describeFormula())
                .isEqualTo("ln(1+조회수) + 0.5·ln(1+좋아요) + 0.5·ln(1+댓글) + 3.0 (여행자 제출)");
    }
}

    
    @Nested
    class EngineStatusDrillTraceTest {

    private static final String PRIMARY_MODEL = "primary-model";
    private static final String SECONDARY_MODEL = "secondary-model";

    @Test
    void marksUnknownModelNameAsDrillTrace() {
        assertThat(EngineStatusService.isDrillModel("claude-invalid-model-b", Set.of(PRIMARY_MODEL, SECONDARY_MODEL)))
                .isTrue();
    }

    @Test
    void keepsConfiguredModelsAndUnrecordedModelAsRealFailures() {
        assertThat(EngineStatusService.isDrillModel(SECONDARY_MODEL, Set.of(PRIMARY_MODEL, SECONDARY_MODEL))).isFalse();
        assertThat(EngineStatusService.isDrillModel(PRIMARY_MODEL, Set.of(PRIMARY_MODEL, SECONDARY_MODEL))).isFalse();
        assertThat(EngineStatusService.isDrillModel(null, Set.of(PRIMARY_MODEL, SECONDARY_MODEL))).isFalse();
    }

    @Test
    void namesLanguagesInKoreanIncludingRegionalCodes() {
        assertThat(KoreanCodeLabels.toLanguageName("th")).isEqualTo("태국어");
        assertThat(KoreanCodeLabels.toLanguageName("en-US")).isEqualTo("영어");
        assertThat(KoreanCodeLabels.toLanguageName("zh-TW")).isEqualTo("중국어 번체");
        assertThat(KoreanCodeLabels.toLanguageName("xx")).isEqualTo("xx");
    }
}

    
    @Nested
    class CollectionFunnelCalculatorTest {

    @Test
    void countsCollectedVideosAndDistinctPlaces() {
        Set<String> collectedVideoKeys = Set.of("video-1", "video-2", "video-3");
        List<FunnelMention> mentions = List.of(
                new FunnelMention("video-1", "official:000072", true),
                new FunnelMention("video-1", "name:saltbread", false),
                // 같은 장소가 다른 영상에도 나옴 > 장소 수는 1
                new FunnelMention("video-2", "official:000072", true),
                // 수집 영상이 아닌 것(샘플·여행자 제출)은 제외
                new FunnelMention("sample-01", "official:000286", true));

        CollectionFunnel collectionFunnel = CollectionFunnelCalculator.calculate(collectedVideoKeys, mentions);

        assertThat(collectionFunnel).isEqualTo(new CollectionFunnel(3, 2, 2, 1));
    }

    @Test
    void returnsZerosWhenNothingWasCollected() {
        assertThat(CollectionFunnelCalculator.calculate(Set.of(), List.of()))
                .isEqualTo(new CollectionFunnel(0, 0, 0, 0));
    }
}
}
