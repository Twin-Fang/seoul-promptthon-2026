package kr.twinfang.seoulit.matching;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import org.junit.jupiter.api.Test;

class SearchAttemptPlannerTest {

    private final SearchAttemptPlanner searchAttemptPlanner = new SearchAttemptPlanner();

    @Test
    void plansKoreanThenEnglishThenRegionThenOtherCategory() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "Gamkkotdang", "감꽃당", "Gamkkotdang", PlaceCategory.RESTAURANT, "Ikseon", "egg tarts",
                ExtractionConfidence.HIGH);

        List<SearchAttempt> searchAttempts = searchAttemptPlanner.planAttempts(extractedPlace);

        assertThat(searchAttempts).containsExactly(
                new SearchAttempt("restaurant", "감꽃당", null, "ko"),
                new SearchAttempt("restaurant", "Gamkkotdang", null, "en"),
                new SearchAttempt("restaurant", null, "Ikseon", "en"),
                new SearchAttempt("shopping", "감꽃당", null, "ko"));
    }

    @Test
    void skipsStepsWithoutValuesAndFallsBackToOriginalName() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "Blue Hour Records Bar", "", "", PlaceCategory.RESTAURANT, "", "tiny vinyl bar",
                ExtractionConfidence.MID);

        assertThat(searchAttemptPlanner.planAttempts(extractedPlace)).containsExactly(
                new SearchAttempt("restaurant", "Blue Hour Records Bar", null, "en"),
                new SearchAttempt("shopping", "Blue Hour Records Bar", null, "en"));
    }

    @Test
    void neverPlansMoreThanFourAttempts() {
        ExtractedPlace extractedPlace = new ExtractedPlace(
                "景福宮", "경복궁", "Gyeongbokgung Palace", PlaceCategory.ATTRACTION, "Jongno", "景福宮",
                ExtractionConfidence.HIGH);

        assertThat(searchAttemptPlanner.planAttempts(extractedPlace))
                .hasSizeLessThanOrEqualTo(SearchAttemptPlanner.MAXIMUM_ATTEMPT_COUNT);
    }
}
