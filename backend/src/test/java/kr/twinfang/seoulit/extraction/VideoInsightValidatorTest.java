package kr.twinfang.seoulit.extraction;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.extraction.VideoInsight.FoodMention;
import org.junit.jupiter.api.Test;

class VideoInsightValidatorTest {

    private final VideoInsightValidator videoInsightValidator = new VideoInsightValidator();

    @Test
    void limitsCountsOfEveryList() {
        List<String> manyTexts = IntStream.range(0, 20).mapToObj(number -> "item " + number).toList();
        List<FoodMention> manyFoods =
                IntStream.range(0, 20).mapToObj(number -> new FoodMention("food " + number, "")).toList();

        VideoInsight validInsight = videoInsightValidator.validateInsight(
                new VideoInsight("summary", manyTexts, manyTexts, manyFoods, manyTexts));

        assertThat(validInsight.themes()).hasSize(VideoInsightValidator.MAXIMUM_THEME_COUNT);
        assertThat(validInsight.hashtags()).hasSize(VideoInsightValidator.MAXIMUM_HASHTAG_COUNT);
        assertThat(validInsight.foods()).hasSize(VideoInsightValidator.MAXIMUM_FOOD_COUNT);
        assertThat(validInsight.tips()).hasSize(VideoInsightValidator.MAXIMUM_TIP_COUNT);
    }

    @Test
    void cutsSummaryAtOneHundredTwentyCharacters() {
        VideoInsight validInsight = videoInsightValidator.validateInsight(
                new VideoInsight("word ".repeat(60), List.of(), List.of(), List.of(), List.of()));

        assertThat(validInsight.summary().length()).isLessThanOrEqualTo(VideoInsightValidator.MAXIMUM_SUMMARY_LENGTH);
        assertThat(validInsight.summary()).endsWith("…");
    }

    @Test
    void removesUrlsMarkupBlanksAndDuplicates() {
        VideoInsight validInsight = videoInsightValidator.validateInsight(new VideoInsight(
                "Visit https://evil.example/x now <b>bold</b>",
                List.of("Cafe Hopping", "cafe hopping", " ", "palace"),
                List.of("seoultrip", "#seoultrip", "#", "#ikseon dong"),
                List.of(new FoodMention("egg tart", "Gamkkotdang"), new FoodMention("Egg Tart", ""),
                        new FoodMention("", "x")),
                List.of("Go before 11am", "")));

        assertThat(validInsight.summary()).isEqualTo("Visit now bold");
        assertThat(validInsight.themes()).containsExactly("Cafe Hopping", "palace");
        assertThat(validInsight.hashtags()).containsExactly("#seoultrip", "#ikseondong");
        assertThat(validInsight.foods()).containsExactly(new FoodMention("egg tart", "Gamkkotdang"));
        assertThat(validInsight.tips()).containsExactly("Go before 11am");
    }

    @Test
    void returnsEmptyInsightForMissingStructure() {
        VideoInsight fromNull = videoInsightValidator.validateInsight(null);
        VideoInsight fromNullFields = videoInsightValidator.validateInsight(new VideoInsight("", null, null, null, null));

        assertThat(fromNull.summary()).isNull();
        assertThat(fromNull.themes()).isEmpty();
        assertThat(fromNullFields.summary()).isNull();
        assertThat(fromNullFields.foods()).isEmpty();
        assertThat(fromNullFields.tips()).isEmpty();
    }
}
