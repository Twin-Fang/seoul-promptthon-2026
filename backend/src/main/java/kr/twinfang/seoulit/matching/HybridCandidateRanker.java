package kr.twinfang.seoulit.matching;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.rag.VectorSearchHit;
import kr.twinfang.seoulit.visitseoul.ContentIdParser;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 하이브리드 후보 정렬: 벡터 결과 + 키워드 결과 합치기(같은 장소는 1건) > 합친 점수순 > 상위 10건
 * 합친 점수 = 0.5 × 벡터 유사도(0~1) + 0.5 × 이름 유사도(0~1), 키워드만 나온 후보의 벡터 유사도는 0
 */
@Component
@RequiredArgsConstructor
public class HybridCandidateRanker {

    private static final double VECTOR_SIMILARITY_WEIGHT = 0.5;
    private static final double NAME_SIMILARITY_WEIGHT = 0.5;
    // CandidateRanker 이름 유사도 만점
    private static final double NAME_SIMILARITY_FULL_SCORE = 100.0;

    private final CandidateRanker candidateRanker;

    /**
     * 장소 1건의 후보 합치기 (vectorHits가 비면 키워드 후보만 이름 유사도순)
     */
    public List<MatchCandidate> rankCandidates(
            ExtractedPlace extractedPlace, List<OfficialCandidate> keywordCandidates, List<VectorSearchHit> vectorHits) {
        Map<String, MatchCandidate> candidateByBaseId = new LinkedHashMap<>();
        keywordCandidates.forEach(keywordCandidate -> candidateByBaseId.putIfAbsent(
                ContentIdParser.toBaseId(keywordCandidate.contentId()),
                new MatchCandidate(keywordCandidate, CandidateSource.KEYWORD, null)));
        // 같은 장소가 양쪽에 있으면 BOTH (키워드 쪽 언어판 유지, 유사도는 벡터 값)
        vectorHits.forEach(vectorHit -> candidateByBaseId.merge(
                ContentIdParser.toBaseId(vectorHit.candidate().contentId()),
                new MatchCandidate(vectorHit.candidate(), CandidateSource.VECTOR, vectorHit.similarity()),
                (keywordCandidate, vectorCandidate) -> keywordCandidate.source() == CandidateSource.KEYWORD
                        ? new MatchCandidate(
                                keywordCandidate.candidate(), CandidateSource.BOTH, vectorCandidate.similarity())
                        : keywordCandidate));
        return candidateByBaseId.values().stream()
                .sorted(Comparator.comparingDouble(
                                (MatchCandidate matchCandidate) -> calculateHybridScore(extractedPlace, matchCandidate))
                        .reversed())
                .limit(CandidateRanker.MAXIMUM_CANDIDATE_COUNT)
                .toList();
    }

    double calculateHybridScore(ExtractedPlace extractedPlace, MatchCandidate matchCandidate) {
        double vectorSimilarity = matchCandidate.similarity() == null ? 0.0 : matchCandidate.similarity();
        double nameSimilarity =
                candidateRanker.calculateSimilarityScore(extractedPlace, matchCandidate.candidate())
                        / NAME_SIMILARITY_FULL_SCORE;
        return VECTOR_SIMILARITY_WEIGHT * vectorSimilarity + NAME_SIMILARITY_WEIGHT * nameSimilarity;
    }
}
