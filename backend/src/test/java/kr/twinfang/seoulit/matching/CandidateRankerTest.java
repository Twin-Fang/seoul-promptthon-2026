package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import org.junit.jupiter.api.Test;

class CandidateRankerTest {

    private static final ExtractedPlace GYEONGBOKGUNG = new ExtractedPlace(
            "Gyeongbokgung", "경복궁", "Gyeongbokgung Palace", PlaceCategory.ATTRACTION, "Jongno", "palace",
            ExtractionConfidence.HIGH);

    private final CandidateRanker candidateRanker = new CandidateRanker();

    @Test
    void putsExactTitleFirstAndKeepsFiveCandidates() {
        List<OfficialCandidate> candidates = new ArrayList<>(List.of(
                createCandidate("ENP0tr3vu", "KWON Soon chang Invitational Exhibition"),
                createCandidate("ENP001694", "Gallery Hyundai"),
                createCandidate("ENP5ffjaz", "Gyeongbokgung Palace Luggage Storage"),
                createCandidate("ENP001899", "Gwanghwamun Square"),
                createCandidate("ENP003796", "Bugaksan Mountain"),
                createCandidate("ENP000072", "Gyeongbokgung Palace"),
                createCandidate("ENPfk9nxi", "Gyeongbokgung Palace Jibokjae")));

        List<OfficialCandidate> rankedCandidates = candidateRanker.rankCandidates(GYEONGBOKGUNG, candidates);

        assertThat(rankedCandidates).hasSize(CandidateRanker.MAXIMUM_CANDIDATE_COUNT);
        assertThat(rankedCandidates.get(0).contentId()).isEqualTo("ENP000072");
        assertThat(candidateRanker.hasStrongCandidate(GYEONGBOKGUNG, candidates)).isTrue();
    }

    @Test
    void removesOtherLanguageEditionsOfTheSamePlace() {
        List<OfficialCandidate> candidates =
                List.of(createCandidate("KOP000072", "경복궁"), createCandidate("ENP000072", "Gyeongbokgung Palace"));

        assertThat(candidateRanker.rankCandidates(GYEONGBOKGUNG, candidates))
                .extracting(OfficialCandidate::contentId)
                .containsExactly("KOP000072");
    }

    @Test
    void reportsNoStrongCandidateForUnrelatedTitles() {
        List<OfficialCandidate> candidates =
                List.of(createCandidate("ENP037008", "Ikseon-dong Hanok Village"), createCandidate("ENP1", "Cafe Onion"));

        assertThat(candidateRanker.hasStrongCandidate(GYEONGBOKGUNG, candidates)).isFalse();
    }

    private OfficialCandidate createCandidate(String contentId, String title) {
        return new OfficialCandidate(contentId, "en", "attraction", title, "", "Seoul", 37.57, 126.98);
    }
}
