package kr.twinfang.seoulit.matching;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;

/**
 * S3 결과: 장소별 후보 목록(입력과 같은 순서, 최대 10건씩), 검색 방식, 데이터 서버가 확정한 장소 번호 > 콘텐츠 ID, 장소 번호 > 관광 데이터 밖 가게
 */
public record PlaceSearchResult(
        List<List<MatchCandidate>> candidatesByPlaceIndex,
        RetrievalMode retrievalMode,
        Map<Integer, String> confirmedContentIdByPlaceIndex,
        Map<Integer, LocatedPlace> locatedPlaceByPlaceIndex,
        Map<Integer, List<String>> verifiedSourcesByPlaceIndex,
        // 장소 번호 > match_place 원본 (화면 표시용)
        Map<Integer, JsonNode> matchResultByPlaceIndex) {

    public PlaceSearchResult(List<List<MatchCandidate>> candidatesByPlaceIndex, RetrievalMode retrievalMode) {
        this(candidatesByPlaceIndex, retrievalMode, Map.of(), Map.of(), Map.of(), Map.of());
    }

    /**
     * S4 입력용: 장소별 공식 콘텐츠 목록 (확정된 장소는 판정이 필요 없어 빈 목록)
     */
    public List<List<OfficialCandidate>> toCandidateListsNeedingJudgement() {
        return IntStream.range(0, candidatesByPlaceIndex.size())
                .mapToObj(placeIndex -> confirmedContentIdByPlaceIndex.containsKey(placeIndex)
                                || locatedPlaceByPlaceIndex.containsKey(placeIndex)
                        ? List.<OfficialCandidate>of()
                        : candidatesByPlaceIndex.get(placeIndex).stream().map(MatchCandidate::candidate).toList())
                .toList();
    }

    /**
     * 확정된 장소 번호 > 그 후보
     */
    public Map<Integer, OfficialCandidate> findConfirmedCandidates() {
        Map<Integer, OfficialCandidate> confirmedCandidateByPlaceIndex = new HashMap<>();
        confirmedContentIdByPlaceIndex.forEach((placeIndex, contentId) -> candidatesByPlaceIndex.get(placeIndex)
                .stream()
                .map(MatchCandidate::candidate)
                .filter(candidate -> candidate.contentId().equals(contentId))
                .findFirst()
                .ifPresent(candidate -> confirmedCandidateByPlaceIndex.put(placeIndex, candidate)));
        return confirmedCandidateByPlaceIndex;
    }

    public int countCandidates() {
        return candidatesByPlaceIndex.stream().mapToInt(List::size).sum();
    }
}
