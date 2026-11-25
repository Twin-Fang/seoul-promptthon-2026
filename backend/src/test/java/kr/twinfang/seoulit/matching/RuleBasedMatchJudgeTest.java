package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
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
        ClaudeClient failingClaudeClient = new ClaudeClient(null, null, ExpansionPropertiesFixture.create()) {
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
}
