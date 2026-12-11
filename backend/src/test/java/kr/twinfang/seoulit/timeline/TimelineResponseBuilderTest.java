package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceView;
import org.junit.jupiter.api.Test;

class TimelineResponseBuilderTest {

    private final TimelineResponseBuilder responseBuilder = new TimelineResponseBuilder();

    private static ExtractedPlace place(String name) {
        return new ExtractedPlace(name, "", "", PlaceCategory.ATTRACTION, "", name, ExtractionConfidence.HIGH);
    }

    private static OfficialPlaceView officialView(String baseId, String title) {
        return new OfficialPlaceView(
                "cid-" + baseId, baseId, title, "", "addr", "", "", 37.5, 127.0, List.of(), List.of(), null, null);
    }

    private static MergedSegment segment(double start, double end, String... placeKeys) {
        return new MergedSegment(start, end, "", "", List.of(), List.of(placeKeys), "img");
    }

    @Test
    void placesResolvedToTheSameOfficialPlaceAreMergedAndSegmentsFollowTheNewKey() {
        MergedTimeline merged = new MergedTimeline(
                List.of(segment(0, 1, "name:a"), segment(1, 2, "name:b")),
                List.of(
                        new MergedPlace("name:a", place("Changdeokgung"), List.of(new TimeRange(0, 1))),
                        new MergedPlace("name:b", place("창덕궁"), List.of(new TimeRange(1, 2)))));
        List<OfficialPlaceView> officialViews = List.of(officialView("B1", "창덕궁"), officialView("B1", "창덕궁"));

        TimelineResponse response = responseBuilder.build(merged, officialViews, java.util.Collections.nCopies(2, null), "vid", "https://u", "t", 2.0, 10, null);

        assertThat(response.places()).hasSize(1);
        TimelineResponse.Place mergedPlace = response.places().get(0);
        assertThat(mergedPlace.placeKey()).isEqualTo("official:B1");
        assertThat(mergedPlace.matchStatus()).isEqualTo(MatchStatus.MATCHED);
        assertThat(mergedPlace.displayName()).isEqualTo("창덕궁");
        assertThat(mergedPlace.appearances()).hasSize(2);
        assertThat(response.segments().get(1).placeKeys()).containsExactly("official:B1");
    }

    @Test
    void unmatchedPlaceKeepsItsNameAndIsMarkedUnverified() {
        MergedTimeline merged = new MergedTimeline(
                List.of(segment(0, 1, "name:x")),
                List.of(new MergedPlace("name:x", place("Some Cafe"), List.of(new TimeRange(0, 1)))));

        TimelineResponse response = responseBuilder.build(
                merged, java.util.Collections.singletonList(null), java.util.Collections.singletonList(null), "vid", "https://u", "t", 1.0, 5, null);

        assertThat(response.places().get(0).matchStatus()).isEqualTo(MatchStatus.UNVERIFIED);
        assertThat(response.places().get(0).displayName()).isEqualTo("Some Cafe");
        assertThat(response.places().get(0).official()).isNull();
    }
}
