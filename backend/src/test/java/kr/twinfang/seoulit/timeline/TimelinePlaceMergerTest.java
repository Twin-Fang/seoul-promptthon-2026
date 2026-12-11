package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Set;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedPlace;
import kr.twinfang.seoulit.timeline.MergedTimeline.MergedSegment;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.ExistingPlace;
import kr.twinfang.seoulit.timeline.TimelinePlaceMerger.NameMatch;
import org.junit.jupiter.api.Test;

class TimelinePlaceMergerTest {

    private final TimelinePlaceMerger merger = new TimelinePlaceMerger();

    private static MergedPlace place(String key, String nameOriginal, String nameEn, double start) {
        return new MergedPlace(
                key,
                new ExtractedPlace(nameOriginal, "", nameEn, PlaceCategory.ATTRACTION, "", "",
                        ExtractionConfidence.HIGH),
                List.of(new TimeRange(start, start + 1)));
    }

    @Test
    void placeWithAnyMatchingNameJoinsTheExistingCard() {
        MergedTimeline timeline = new MergedTimeline(List.of(), List.of(
                place("name:gwangjangmarket", "광장시장", "Gwangjang Market", 0),
                place("name:newcafe", "New Cafe", "", 1)));

        NameMatch nameMatch = merger.matchByName(timeline,
                List.of(new ExistingPlace(31L, java.util.Arrays.asList("gwangjang  market", null), null)));

        assertThat(nameMatch.existingIdByKey()).containsExactly(Map.entry("name:gwangjangmarket", 31L));
        assertThat(nameMatch.newPlaces()).extracting(MergedPlace::placeKey).containsExactly("name:newcafe");
        // 빈 근거는 이름으로 채움 (저장 칸이 필수)
        assertThat(nameMatch.newPlaces().get(0).extractedPlace().evidence()).isEqualTo("New Cafe");
    }

    @Test
    void appearancesOfKeysPointingToOneCardAreJoinedInTimeOrder() {
        MergedTimeline timeline = new MergedTimeline(
                List.of(new MergedSegment(0, 1, "", "", List.of(), List.of("name:b", "name:a"), "image")),
                List.of(place("name:a", "A", "", 5), place("name:b", "B", "", 0)));

        VideoTimeline videoTimeline = merger.buildTimeline(
                timeline, Map.of("name:a", 7L, "name:b", 7L), Set.of(7L), 6, java.util.List.of("/api/scene-images/x/0"));

        assertThat(videoTimeline.places()).hasSize(1);
        assertThat(videoTimeline.places().get(0).appearances())
                .extracting(TimeRange::startSeconds).containsExactly(0.0, 5.0);
        assertThat(videoTimeline.places().get(0).isFoundInVideo()).isTrue();
        assertThat(videoTimeline.segments().get(0).placeMentionIds()).containsExactly(7L);
        assertThat(videoTimeline.withoutThumbnails().segments().get(0).thumbnailBase64()).isNull();
    }
}
