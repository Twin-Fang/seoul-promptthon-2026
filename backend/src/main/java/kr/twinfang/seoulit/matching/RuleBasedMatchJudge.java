package kr.twinfang.seoulit.matching;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * S4 대체 판정(LLM 실패·시간 초과 시): 첫 후보의 이름이 거의 같을 때만 채택, 아니면 미확인
 * 거의 같음: 정규화한 이름이 같거나(100점) 한쪽이 다른 쪽을 포함하고 길이가 90% 이상(87점 이상)
 */
@Component
@RequiredArgsConstructor
public class RuleBasedMatchJudge {

    public static final double NEAR_EXACT_NAME_SCORE = 87.0;

    private final CandidateRanker candidateRanker;

    /**
     * 장소 번호 > 채택한 후보 (이름이 거의 같은 후보가 없는 장소는 없음)
     */
    public Map<Integer, OfficialCandidate> judgeMatches(
            List<ExtractedPlace> extractedPlaces, List<List<OfficialCandidate>> candidatesByPlaceIndex) {
        Map<Integer, OfficialCandidate> matchedCandidateByPlaceIndex = new HashMap<>();
        for (int placeIndex = 0; placeIndex < extractedPlaces.size(); placeIndex++) {
            List<OfficialCandidate> candidates = candidatesByPlaceIndex.get(placeIndex);
            if (candidates.isEmpty()) {
                continue;
            }
            OfficialCandidate topCandidate = candidates.get(0);
            double nameScore = candidateRanker.calculateSimilarityScore(extractedPlaces.get(placeIndex), topCandidate);
            if (nameScore >= NEAR_EXACT_NAME_SCORE) {
                matchedCandidateByPlaceIndex.put(placeIndex, topCandidate);
            }
        }
        return matchedCandidateByPlaceIndex;
    }
}
