package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTaskSettingsFixture;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.rag.VectorSearchHit;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class RuleBasedMatchJudgeTest {

    private static final ExtractedPlace GYEONGBOKGUNG = new ExtractedPlace(
            "Gyeongbokgung palace", "경복궁", "Gyeongbokgung Palace", PlaceCategory.ATTRACTION, "Jongno",
            "then Gyeongbokgung palace", ExtractionConfidence.HIGH);
    private static final ExtractedPlace SEONGSU = new ExtractedPlace(
            "Seongsu cafe street", "성수동 카페거리", "Seongsu Cafe Street", PlaceCategory.RESTAURANT, "Seongsu",
            "cafes on Seongsu cafe street", ExtractionConfidence.MID);
    private static final OfficialCandidate GYEONGBOKGUNG_OFFICIAL = createCandidate("KOP000072", "경복궁");
    private static final OfficialCandidate SEONGSU_CAFE = createCandidate("ENPc35r9m", "Cafe noci Seongsu");

    private final RuleBasedMatchJudge ruleBasedMatchJudge = new RuleBasedMatchJudge(new CandidateRanker());

    // 지도에서만 찾은 장소도 판정 대상, 데이터 서버가 확정한 장소만 제외 (#322)
    @Test
    void sendsMapOnlyPlacesToJudgementButSkipsConfirmedOnes() {
        OfficialCandidate palace = createCandidate("tour-127642", "창덕궁과 후원 [유네스코 세계유산]");
        OfficialCandidate market = createCandidate("tour-132183", "광장시장");
        List<List<MatchCandidate>> candidatesByPlaceIndex = List.of(
                List.of(new MatchCandidate(palace, CandidateSource.KEYWORD, null)),
                List.of(new MatchCandidate(market, CandidateSource.KEYWORD, null)));
        LocatedPlace mapPlace = new LocatedPlace("mapData", "창덕궁", "고궁", "서울 종로구 율곡로 99", 37.58, 126.99, null, null, null);
        PlaceSearchResult searchResult = new PlaceSearchResult(
                candidatesByPlaceIndex, RetrievalMode.HYBRID, Map.of(1, "tour-132183"), Map.of(0, mapPlace), Map.of(),
                Map.of());

        List<List<OfficialCandidate>> needingJudgement = searchResult.toCandidateListsNeedingJudgement();

        assertThat(needingJudgement.get(0)).containsExactly(palace);
        assertThat(needingJudgement.get(1)).isEmpty();
    }

    @Test
    void acceptsTopCandidateOnlyWhenNameIsNearExact() {
        Map<Integer, OfficialCandidate> matchedCandidates = ruleBasedMatchJudge.judgeMatches(
                List.of(GYEONGBOKGUNG, SEONGSU, SEONGSU),
                List.of(List.of(GYEONGBOKGUNG_OFFICIAL), List.of(SEONGSU_CAFE), List.of()));

        assertThat(matchedCandidates).containsOnlyKeys(0);
        assertThat(matchedCandidates.get(0)).isEqualTo(GYEONGBOKGUNG_OFFICIAL);
    }

    @Test
    void doesNotAcceptNearExactCandidateThatIsNotFirst() {
        Map<Integer, OfficialCandidate> matchedCandidates = ruleBasedMatchJudge.judgeMatches(
                List.of(GYEONGBOKGUNG), List.of(List.of(createCandidate("KOPldz98j", "경복궁 돌담길"), GYEONGBOKGUNG_OFFICIAL)));

        assertThat(matchedCandidates).isEmpty();
    }

    // Claude 호출이 실패하면 규칙 기반 판정으로 대체하고 대체 동작을 기록
    @Test
    void fallsBackToRuleBasedJudgeWhenLlmFails() {
        ClaudeClient failingClaudeClient = new ClaudeClient(null, null, LlmTaskSettingsFixture.create()) {
            @Override
            public <T> T requestStructuredOutput(LlmRequest<T> llmRequest, CallTrace callTrace) {
                throw new SeoulitException(ErrorCode.LLM_FAILED);
            }
        };
        PlaceMatchJudgeService placeMatchJudgeService = new PlaceMatchJudgeService(
                failingClaudeClient, new ObjectMapper(), new PromptTemplateLoader(), ruleBasedMatchJudge);
        CallTrace callTrace = new CallTrace();

        MatchJudgementResult judgementResult = placeMatchJudgeService.judgeMatches(
                List.of(GYEONGBOKGUNG, SEONGSU),
                List.of(List.of(GYEONGBOKGUNG_OFFICIAL), List.of(SEONGSU_CAFE)),
                callTrace);

        assertThat(judgementResult.isRuleBasedFallback()).isTrue();
        assertThat(judgementResult.matchedCandidateByPlaceIndex()).containsOnlyKeys(0);
        assertThat(judgementResult.validatedOutput().judgements())
                .extracting(PlaceMatchJudgement::candidateId)
                .containsExactly("KOP000072", PlaceMatchJudgeService.NOT_FOUND_CANDIDATE_ID);
        assertThat(callTrace.findFallbacksByStep(PipelineStep.S4))
                .singleElement()
                .satisfies(fallbackRecord -> assertThat(fallbackRecord.operation())
                        .isEqualTo(FallbackKind.RULE_BASED_JUDGE.getOperationName()));
    }

    private static OfficialCandidate createCandidate(String contentId, String title) {
        return new OfficialCandidate(contentId, "ko", "attraction", title, "", "서울", 37.57, 126.97);
    }

    
    @Nested
    class CandidateRankerTest {

    private static final ExtractedPlace GYEONGBOKGUNG = new ExtractedPlace(
            "Gyeongbokgung", "경복궁", "Gyeongbokgung Palace", PlaceCategory.ATTRACTION, "Jongno", "palace",
            ExtractionConfidence.HIGH);

    private final CandidateRanker candidateRanker = new CandidateRanker();

    @Test
    void putsExactTitleFirstAndKeepsEveryCandidateUnderTheLimit() {
        List<OfficialCandidate> candidates = new ArrayList<>(List.of(
                createCandidate("ENP0tr3vu", "KWON Soon chang Invitational Exhibition"),
                createCandidate("ENP001694", "Gallery Hyundai"),
                createCandidate("ENP5ffjaz", "Gyeongbokgung Palace Luggage Storage"),
                createCandidate("ENP001899", "Gwanghwamun Square"),
                createCandidate("ENP003796", "Bugaksan Mountain"),
                createCandidate("ENP000072", "Gyeongbokgung Palace"),
                createCandidate("ENPfk9nxi", "Gyeongbokgung Palace Jibokjae")));

        List<OfficialCandidate> rankedCandidates = candidateRanker.rankCandidates(GYEONGBOKGUNG, candidates);

        assertThat(rankedCandidates).hasSize(candidates.size());
        assertThat(rankedCandidates.get(0).contentId()).isEqualTo("ENP000072");
        assertThat(candidateRanker.hasStrongCandidate(GYEONGBOKGUNG, candidates)).isTrue();
    }

    // 부속 시설 제목이 짧아 점수가 더 높아도, 정식 명칭이 긴 본체가 후보에서 잘리면 안 됨 (#322)
    @Test
    void keepsPlaceWithLongOfficialTitleAmongManyShorterFacilityTitles() {
        ExtractedPlace changdeokgung = new ExtractedPlace(
                "CHANGDEOGGUNG 창덕궁", "창덕궁", "", PlaceCategory.ATTRACTION, "Jongno", "CHANGDEOGGUNG 창덕궁",
                ExtractionConfidence.HIGH);
        List<OfficialCandidate> candidates = List.of(
                createCandidate("tour-1605908", "창덕궁 향나무"),
                createCandidate("tour-1604941", "창덕궁 낙선재"),
                createCandidate("tour-1605920", "창덕궁 다래나무"),
                createCandidate("tour-1604953", "창덕궁 인정문"),
                createCandidate("tour-1112029", "창덕궁 소극장"),
                createCandidate("tour-1291408", "창덕궁 달빛기행"),
                createCandidate("tour-127642", "창덕궁과 후원 [유네스코 세계유산]"));

        assertThat(candidateRanker.rankCandidates(changdeokgung, candidates))
                .extracting(OfficialCandidate::contentId)
                .contains("tour-127642");
    }

    @Test
    void removesOtherLanguageEditionsOfTheSamePlace() {
        List<OfficialCandidate> candidates =
                List.of(createCandidate("KOP000072", "경복궁"), createCandidate("ENP000072", "Gyeongbokgung Palace"));

        assertThat(candidateRanker.rankCandidates(GYEONGBOKGUNG, candidates))
                .extracting(OfficialCandidate::contentId)
                .containsExactly("KOP000072");
    }

    @Test
    void reportsNoStrongCandidateForUnrelatedTitles() {
        List<OfficialCandidate> candidates =
                List.of(createCandidate("ENP037008", "Ikseon-dong Hanok Village"), createCandidate("ENP1", "Cafe Onion"));

        assertThat(candidateRanker.hasStrongCandidate(GYEONGBOKGUNG, candidates)).isFalse();
    }

    private OfficialCandidate createCandidate(String contentId, String title) {
        return new OfficialCandidate(contentId, "en", "attraction", title, "", "Seoul", 37.57, 126.98);
    }
}

    
    @Nested
    class HybridCandidateRankerTest {

    private static final ExtractedPlace INSADONG = new ExtractedPlace(
            "Insadong", "인사동", "Insadong", PlaceCategory.SHOPPING, "Insa", "loved Insadong",
            ExtractionConfidence.HIGH);

    private final HybridCandidateRanker hybridCandidateRanker = new HybridCandidateRanker(new CandidateRanker());

    @Test
    void marksSourceAsBothWhenSamePlaceComesFromKeywordAndVector() {
        OfficialCandidate koreanVersion = createCandidate("KOP000111", "인사동");
        OfficialCandidate englishVersion = createCandidate("ENP000111", "Insa-dong");

        List<MatchCandidate> rankedCandidates = hybridCandidateRanker.rankCandidates(
                INSADONG, List.of(koreanVersion), List.of(new VectorSearchHit(englishVersion, 0.82)));

        assertThat(rankedCandidates).hasSize(1);
        assertThat(rankedCandidates.get(0).source()).isEqualTo(CandidateSource.BOTH);
        assertThat(rankedCandidates.get(0).candidate()).isEqualTo(koreanVersion);
        assertThat(rankedCandidates.get(0).similarity()).isEqualTo(0.82);
    }

    @Test
    void ranksByVectorSimilarityPlusNameSimilarity() {
        OfficialCandidate exactNameFromVector = createCandidate("KOP000111", "인사동");
        OfficialCandidate unrelatedButCloseVector = createCandidate("KOP000222", "교보 핫트랙스 광화문점");
        OfficialCandidate keywordOnlyUnrelated = createCandidate("KOP000333", "구하산방");

        List<MatchCandidate> rankedCandidates = hybridCandidateRanker.rankCandidates(
                INSADONG,
                List.of(keywordOnlyUnrelated),
                List.of(new VectorSearchHit(unrelatedButCloseVector, 0.70), new VectorSearchHit(exactNameFromVector, 0.65)));

        assertThat(rankedCandidates).extracting(matchCandidate -> matchCandidate.candidate().contentId())
                .containsExactly("KOP000111", "KOP000222", "KOP000333");
        assertThat(rankedCandidates.get(0).source()).isEqualTo(CandidateSource.VECTOR);
        assertThat(rankedCandidates.get(2).source()).isEqualTo(CandidateSource.KEYWORD);
        assertThat(rankedCandidates.get(2).similarity()).isNull();
    }

    @Test
    void keepsAtMostTheMaximumCandidateCountAndWorksWithoutVectorHits() {
        List<OfficialCandidate> keywordCandidates = new ArrayList<>();
        for (int candidateNumber = 0; candidateNumber < CandidateRanker.MAXIMUM_CANDIDATE_COUNT + 4; candidateNumber++) {
            keywordCandidates.add(createCandidate("KOP00090" + candidateNumber, "가게 " + candidateNumber));
        }
        keywordCandidates.add(createCandidate("KOP000111", "인사동"));

        List<MatchCandidate> rankedCandidates =
                hybridCandidateRanker.rankCandidates(INSADONG, keywordCandidates, List.of());

        assertThat(rankedCandidates).hasSize(CandidateRanker.MAXIMUM_CANDIDATE_COUNT);
        assertThat(rankedCandidates.get(0).candidate().contentId()).isEqualTo("KOP000111");
        assertThat(rankedCandidates).allMatch(matchCandidate -> matchCandidate.source() == CandidateSource.KEYWORD);
    }

    private OfficialCandidate createCandidate(String contentId, String title) {
        return new OfficialCandidate(contentId, "ko", "shopping", title, "", "서울 종로구", 37.57, 126.98);
    }
}

    
    @Nested
    class PlaceMatchJudgeServiceTest {

    private static final OfficialCandidate GAMKKOTDANG =
            new OfficialCandidate("ENP031927", "en", "restaurant", "Gamkkotdang", "", "Seoul", 37.57, 126.99);
    private static final OfficialCandidate GWANGJANG_MARKET =
            new OfficialCandidate("ENP000286", "en", "shopping", "Gwangjang Market", "", "Seoul", 37.57, 127.0);

    // Claude 호출 없이 검증 로직만 확인 (클라이언트는 쓰지 않음)
    private final PlaceMatchJudgeService placeMatchJudgeService =
            new PlaceMatchJudgeService(
                    null, new ObjectMapper(), new PromptTemplateLoader(), new RuleBasedMatchJudge(new CandidateRanker()));

    @Test
    void acceptsOnlyCandidateIdsFromThatPlacesCandidateList() {
        List<List<OfficialCandidate>> candidatesByPlaceIndex =
                List.of(List.of(GAMKKOTDANG), List.of(GWANGJANG_MARKET), List.of());
        PlaceMatchJudgementList judgementList = new PlaceMatchJudgementList(List.of(
                new PlaceMatchJudgement(0, "ENP031927"),
                new PlaceMatchJudgement(1, "ENP031927"),
                new PlaceMatchJudgement(2, "ENP999999")));

        Map<Integer, OfficialCandidate> matchedCandidates =
                placeMatchJudgeService.selectValidMatches(judgementList, candidatesByPlaceIndex);

        assertThat(matchedCandidates).containsOnlyKeys(0);
        assertThat(matchedCandidates.get(0)).isEqualTo(GAMKKOTDANG);
    }

    @Test
    void ignoresNotFoundOutOfRangeIndexAndMissingStructure() {
        List<List<OfficialCandidate>> candidatesByPlaceIndex = List.of(List.of(GAMKKOTDANG));
        PlaceMatchJudgementList judgementList = new PlaceMatchJudgementList(List.of(
                new PlaceMatchJudgement(0, PlaceMatchJudgeService.NOT_FOUND_CANDIDATE_ID),
                new PlaceMatchJudgement(7, "ENP031927"),
                new PlaceMatchJudgement(-1, "ENP031927")));

        assertThat(placeMatchJudgeService.selectValidMatches(judgementList, candidatesByPlaceIndex)).isEmpty();
        assertThat(placeMatchJudgeService.selectValidMatches(null, candidatesByPlaceIndex)).isEmpty();
    }
}

    
    @Nested
    class SearchAttemptPlannerTest {

    private final SearchAttemptPlanner searchAttemptPlanner = new SearchAttemptPlanner();

    @Test
    void plansKoreanThenEnglishThenRegionThenOtherCategory() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "Gamkkotdang", "감꽃당", "Gamkkotdang", PlaceCategory.RESTAURANT, "Ikseon", "egg tarts",
                ExtractionConfidence.HIGH);

        List<SearchAttempt> searchAttempts = searchAttemptPlanner.planAttempts(extractedPlace);

        assertThat(searchAttempts).containsExactly(
                new SearchAttempt("restaurant", "감꽃당", null, "ko"),
                new SearchAttempt("restaurant", "Gamkkotdang", null, "en"),
                new SearchAttempt("restaurant", null, "Ikseon", "en"),
                new SearchAttempt("shopping", "감꽃당", null, "ko"));
    }

    @Test
    void skipsStepsWithoutValuesAndFallsBackToOriginalName() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "Blue Hour Records Bar", "", "", PlaceCategory.RESTAURANT, "", "tiny vinyl bar",
                ExtractionConfidence.MID);

        assertThat(searchAttemptPlanner.planAttempts(extractedPlace)).containsExactly(
                new SearchAttempt("restaurant", "Blue Hour Records Bar", null, "en"),
                new SearchAttempt("shopping", "Blue Hour Records Bar", null, "en"));
    }

    @Test
    void neverPlansMoreThanFourAttempts() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "景福宮", "경복궁", "Gyeongbokgung Palace", PlaceCategory.ATTRACTION, "Jongno", "景福宮",
                ExtractionConfidence.HIGH);

        assertThat(searchAttemptPlanner.planAttempts(extractedPlace))
                .hasSizeLessThanOrEqualTo(SearchAttemptPlanner.MAXIMUM_ATTEMPT_COUNT);
    }
}
}
