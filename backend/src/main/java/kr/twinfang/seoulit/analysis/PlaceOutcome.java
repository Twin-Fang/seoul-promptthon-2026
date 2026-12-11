package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import kr.twinfang.seoulit.citydata.RealtimeAreaResult;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.matching.MatchCandidate;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.ResolvedOfficialPlace;

/**
 * 장소 1건의 엔진 결과: 추출값, 공식 정보(미확인이면 null), 실시간 정보, S4에 넘긴 후보, 고른 후보 ID(없으면 null), 관광 데이터 밖 가게(없으면 null)
 */
public record PlaceOutcome(
        ExtractedPlace extractedPlace,
        ResolvedOfficialPlace resolvedOfficialPlace,
        RealtimeAreaResult realtimeResult,
        List<MatchCandidate> matchCandidates,
        String chosenContentId,
        LocatedPlace locatedPlace,
        List<String> verifiedSources,
        // match_place 원본 (화면 표시용, 없으면 null)
        JsonNode matchResult) {

    public PlaceOutcome(ExtractedPlace extractedPlace, ResolvedOfficialPlace resolvedOfficialPlace,
            RealtimeAreaResult realtimeResult, List<MatchCandidate> matchCandidates, String chosenContentId,
            LocatedPlace locatedPlace, List<String> verifiedSources) {
        this(extractedPlace, resolvedOfficialPlace, realtimeResult, matchCandidates, chosenContentId,
                locatedPlace, verifiedSources, null);
    }

    public boolean isMatched() {
        return resolvedOfficialPlace != null;
    }
}
