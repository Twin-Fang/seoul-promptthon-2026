package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.junit.jupiter.api.Test;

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
