package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import org.junit.jupiter.api.Test;

class TimelineAssemblerTest {

    private final TimelineAssembler timelineAssembler = new TimelineAssembler();

    private static ExtractedPlace place(String nameOriginal, String nameEn) {
        return new ExtractedPlace(
                nameOriginal, "", nameEn, PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.HIGH);
    }

    private static ExtractedPlace translatedPlace(String nameOriginal, String nameKo) {
        return new ExtractedPlace(
                nameOriginal, nameKo, "", PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.HIGH);
    }

    private static ExtractedPlace lowPlace(String nameOriginal) {
        return new ExtractedPlace(
                nameOriginal, "", "", PlaceCategory.ATTRACTION, "", nameOriginal, ExtractionConfidence.LOW);
    }

    private static AnalyzerSegment segment(double startSeconds, double endSeconds) {
        return new AnalyzerSegment(startSeconds, endSeconds, "", "image");
    }

    private static SegmentReading reading(String seenSummary, ExtractedPlace... places) {
        return new SegmentReading(seenSummary, List.of(), List.of(places), false);
    }

    @Test
    void mergesTheSamePlaceSeenInSeveralSegmentsIntoOnePlaceWithAppearances() {
        List<AnalyzerSegment> segments = List.of(segment(0, 1), segment(1, 2), segment(2, 3));
        List<SegmentReading> readings = List.of(
                reading("library", place("STARFIELD LIBRARY", "Starfield Library")),
                reading("library again", place("별마당도서관", "Starfield Library")),
                reading("street"));

        MergedTimeline merged = timelineAssembler.mergeReadings(segments, readings);

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances())
                .extracting(TimeRange::startSeconds, TimeRange::endSeconds)
                .containsExactly(org.assertj.core.groups.Tuple.tuple(0.0, 1.0), org.assertj.core.groups.Tuple.tuple(1.0, 2.0));
        assertThat(merged.segments().get(0).placeKeys()).containsExactly(merged.places().get(0).placeKey());
        assertThat(merged.segments().get(2).placeKeys()).isEmpty();
    }

    @Test
    void dropsPlacesWithoutAnyName() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("x", place("", "")))) ;

        assertThat(merged.places()).isEmpty();
    }

    @Test
    void dropsPlacesThatAreLowConfidenceInEverySegment() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("x", lowPlace("그 카페"))));

        assertThat(merged.places()).isEmpty();
        assertThat(merged.segments().get(0).placeKeys()).isEmpty();
    }

    @Test
    void keepsEveryAppearanceWhenOneSegmentReadsThePlaceClearly() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2)),
                List.of(reading("", lowPlace("블란서미술관")), reading("", place("블란서미술관", ""))));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances()).hasSize(2);
    }

    @Test
    void dropsNeighborhoodNames() {
        ExtractedPlace neighborhood = new ExtractedPlace(
                "Seongsu-dong", "", "", PlaceCategory.ATTRACTION, "Seongsu", "Seongsu-dong", ExtractionConfidence.HIGH);

        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), List.of(reading("", neighborhood)));

        assertThat(merged.places()).isEmpty();
    }

    @Test
    void keepsSegmentTextsFromTheReading() {
        SegmentReading segmentReading = new SegmentReading("a market stall", List.of("광장시장"), List.of(), false);

        MergedTimeline merged = timelineAssembler.mergeReadings(List.of(segment(4, 5)), List.of(segmentReading));

        assertThat(merged.segments().get(0).seenSummary()).isEqualTo("a market stall");
        assertThat(merged.segments().get(0).visibleTexts()).containsExactly("광장시장");
        assertThat(merged.segments().get(0).startSeconds()).isEqualTo(4.0);
    }

    @Test
    void aFailedReadingLeavesAnEmptySegment() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)), java.util.Collections.singletonList(null));

        assertThat(merged.segments()).hasSize(1);
        assertThat(merged.segments().get(0).placeKeys()).isEmpty();
        assertThat(merged.segments().get(0).seenSummary()).isEmpty();
    }

    @Test
    void mergesSpellingBranchAndGenericWordVariantsOfOneShop() {
        List<AnalyzerSegment> segments = List.of(segment(0, 1), segment(1, 2), segment(2, 3), segment(3, 4));
        List<SegmentReading> readings = List.of(
                reading("", place("ジュディマリー カフェ", "Judy Mary Cafe")),
                reading("", place("JuDy MaRy", "Judy Mary")),
                reading("", place("불란서미술관", ""), place("누데이크 성수점", "")),
                reading("", place("블란서미술관", ""), place("누데이크", "")));

        MergedTimeline merged = timelineAssembler.mergeReadings(segments, readings);

        assertThat(merged.places()).hasSize(3);
        assertThat(merged.places()).allSatisfy(mergedPlace -> assertThat(mergedPlace.appearances()).hasSize(2));
    }

    @Test
    void keepsDifferentPlacesWithSimilarShortOrExtendedNamesApart() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)),
                List.of(reading("", place("경복궁", ""), place("경복궁역", ""), place("창덕궁", ""))));

        assertThat(merged.places()).hasSize(3);
    }

    @Test
    void keepsPlacesApartWhenOnlyTheirTranslatedNamesCollide() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2)),
                List.of(
                        reading("", place("Bukchon Hanok Village", "Bukchon Hanok Village")),
                        reading("", place("Gahoe-dong Hanok Street", "Bukchon Hanok Village"),
                                place("Bukchon Hanuk Village", "Bukchon Hanok Village"))));

        assertThat(merged.places()).hasSize(2);
        assertThat(merged.places()).extracting(MergedTimeline.MergedPlace::placeKey).doesNotHaveDuplicates();
    }

    @Test
    void mergesARomanizedSignWithTheSameSignWrittenWithItsKoreanName() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1), segment(1, 2), segment(2, 3)),
                List.of(
                        reading("", translatedPlace("CHANGDEOGGUNG", "창덕궁")),
                        reading("", translatedPlace("CHANGDEOGGUNG 창덕궁", "창덕궁")),
                        reading("", translatedPlace("CHANGDEOKGUNG", "창덕궁"))));

        assertThat(merged.places()).hasSize(1);
        assertThat(merged.places().get(0).appearances()).hasSize(3);
    }

    @Test
    void keepsPlacesApartWhenABilingualNameOnlySharesOnePart() {
        MergedTimeline merged = timelineAssembler.mergeReadings(
                List.of(segment(0, 1)),
                List.of(reading("",
                        translatedPlace("CHANGDEOKGUNG 창덕궁역", "창덕궁역"),
                        translatedPlace("CHANGDEOKGUNG", "창덕궁"),
                        translatedPlace("Onion 안국", "어니언"),
                        translatedPlace("Onion", "어니언"))));

        assertThat(merged.places()).hasSize(4);
    }
}
