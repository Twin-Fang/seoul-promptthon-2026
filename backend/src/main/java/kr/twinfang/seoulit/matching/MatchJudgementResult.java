package kr.twinfang.seoulit.matching;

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
}
