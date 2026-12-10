package kr.twinfang.seoulit.matching;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;

/**
 * S4 결과: 장소 번호 > 고른 후보, 검증을 통과한 판정 출력, 규칙 기반 대체 판정 여부
 */
public record MatchJudgementResult(
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex,
        PlaceMatchJudgementList validatedOutput,
        boolean isRuleBasedFallback) {

    public static MatchJudgementResult createEmpty() {
        return new MatchJudgementResult(Map.of(), null, false);
    }

    /**
     * 데이터 서버가 확정한 장소를 판정 결과에 합침
     */
    public MatchJudgementResult withConfirmed(Map<Integer, OfficialCandidate> confirmedCandidateByPlaceIndex) {
        if (confirmedCandidateByPlaceIndex.isEmpty()) {
            return this;
        }
        Map<Integer, OfficialCandidate> mergedCandidates = new HashMap<>(matchedCandidateByPlaceIndex);
        mergedCandidates.putAll(confirmedCandidateByPlaceIndex);
        List<PlaceMatchJudgement> judgements =
                new ArrayList<>(validatedOutput == null ? List.of() : validatedOutput.judgements());
        confirmedCandidateByPlaceIndex.forEach((placeIndex, candidate) ->
                judgements.add(new PlaceMatchJudgement(placeIndex, candidate.contentId())));
        judgements.sort(Comparator.comparingInt(PlaceMatchJudgement::placeIndex));
        return new MatchJudgementResult(mergedCandidates, new PlaceMatchJudgementList(judgements), isRuleBasedFallback);
    }
}
