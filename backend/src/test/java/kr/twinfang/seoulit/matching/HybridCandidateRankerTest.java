package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.rag.VectorSearchHit;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.junit.jupiter.api.Test;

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
