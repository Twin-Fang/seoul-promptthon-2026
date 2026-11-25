package kr.twinfang.seoulit.matching;

import java.util.List;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;

/**
 * S3 결과: 장소별 후보 목록(입력과 같은 순서, 최대 5건씩), 검색 방식
 */
public record PlaceSearchResult(List<List<MatchCandidate>> candidatesByPlaceIndex, RetrievalMode retrievalMode) {

    /**
     * S4 입력용: 장소별 공식 콘텐츠 목록
     */
    public List<List<OfficialCandidate>> toOfficialCandidateLists() {
        return candidatesByPlaceIndex.stream()
                .map(matchCandidates -> matchCandidates.stream().map(MatchCandidate::candidate).toList())
                .toList();
    }

    public int countCandidates() {
        return candidatesByPlaceIndex.stream().mapToInt(List::size).sum();
    }
}
