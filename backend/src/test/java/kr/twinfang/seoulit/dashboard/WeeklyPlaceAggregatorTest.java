package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.WeeklyPlaceAggregator.WeeklyPlaceAggregation;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.EvidenceVideo;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoSource;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class WeeklyPlaceAggregatorTest {

    private static final long VIEW_COUNT = 1_000L;
    private static final double TRAVELER_SUBMITTED_BONUS = 3.0;

    private final WeeklyPlaceAggregator weeklyPlaceAggregator =
            new WeeklyPlaceAggregator(new InterestScoreCalculator(new SeoulitProperties(
                    null, null, null, null, null,
                    new SeoulitProperties.InterestScore(1.0, 0.5, 0.5, TRAVELER_SUBMITTED_BONUS), null)));
    private long nextMentionId = 1L;

    @Test
    void countsSameVideoAndPlaceOnceWhenVideoWasAnalyzedTwice() {
        Video video = createVideo(1L);
        List<PlaceMention> placeMentions =
                List.of(createMention(video, "Gamkkotdang", false), createMention(video, "Gamkkotdang", false));

        TopPlace topPlace = weeklyPlaceAggregator.aggregatePlaces(placeMentions).rankedPlaces().get(0);

        assertThat(topPlace.videoCount()).isEqualTo(1);
        assertThat(topPlace.evidenceVideos()).hasSize(1);
        assertThat(topPlace.interestScore()).isCloseTo(Math.log1p(VIEW_COUNT), within(0.05));
    }

    @Test
    void excludesPairFromScoreWhenAnyDuplicateMentionIsMarked() {
        Video markedVideo = createVideo(1L);
        Video otherVideo = createVideo(2L);
        List<PlaceMention> placeMentions = List.of(
                createMention(markedVideo, "Gamkkotdang", true),
                createMention(markedVideo, "Gamkkotdang", false),
                createMention(otherVideo, "Gamkkotdang", false));

        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(placeMentions);

        TopPlace topPlace = placeAggregation.rankedPlaces().get(0);
        assertThat(topPlace.videoCount()).isEqualTo(1);
        assertThat(topPlace.interestScore()).isCloseTo(Math.log1p(VIEW_COUNT), within(0.05));
        assertThat(topPlace.evidenceVideos()).extracting(EvidenceVideo::isMarkedMismatch).containsExactly(true, false);
        assertThat(topPlace.evidenceVideos()).allSatisfy(
                evidenceVideo -> assertThat(evidenceVideo.analyzedAt()).isNotNull());
        assertThat(placeAggregation.mismatchMarkedPlaces()).isEmpty();
    }

    @Test
    void movesPlaceToMismatchMarkedListWhenEveryPairIsMarked() {
        List<PlaceMention> placeMentions = List.of(
                createMention(createVideo(1L), "Wrong Place", true),
                createMention(createVideo(2L), "Gamkkotdang", false));

        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(placeMentions);

        assertThat(placeAggregation.rankedPlaces()).extracting(TopPlace::displayName).containsExactly("Gamkkotdang");
        assertThat(placeAggregation.rankedPlaces().get(0).rank()).isEqualTo(1);
        assertThat(placeAggregation.mismatchMarkedPlaces()).hasSize(1);
        assertThat(placeAggregation.mismatchMarkedPlaces().get(0).displayName()).isEqualTo("Wrong Place");
        assertThat(placeAggregation.mismatchMarkedPlaces().get(0).evidenceVideos())
                .extracting(EvidenceVideo::isMarkedMismatch)
                .containsExactly(true);
    }

    @Test
    void addsTravelerBonusOncePerPair() {
        Video video = createVideo(1L);
        PlaceMention submittedMention = createMention(video, "Gamkkotdang", false, true);
        PlaceMention collectedMention = createMention(video, "Gamkkotdang", false, false);

        TopPlace topPlace = weeklyPlaceAggregator
                .aggregatePlaces(List.of(collectedMention, submittedMention))
                .rankedPlaces()
                .get(0);

        assertThat(topPlace.submittedCount()).isEqualTo(1);
        assertThat(topPlace.interestScore())
                .isCloseTo(Math.log1p(VIEW_COUNT) + TRAVELER_SUBMITTED_BONUS, within(0.05));
    }

    private Video createVideo(long videoId) {
        Video video = Video.create(
                new CollectedVideo(
                        VideoPlatform.YOUTUBE, "video-" + videoId, null, "Title " + videoId, "channel", null, "en",
                        VIEW_COUNT, null, null, null, true, ""),
                VideoSource.COLLECTED);
        ReflectionTestUtils.setField(video, "id", videoId);
        return video;
    }

    private PlaceMention createMention(Video video, String placeName, boolean isMarkedMismatch) {
        return createMention(video, placeName, isMarkedMismatch, false);
    }

    private PlaceMention createMention(
            Video video, String placeName, boolean isMarkedMismatch, boolean isSubmittedByTraveler) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, isSubmittedByTraveler, 0, null, null);
        PlaceMention placeMention = PlaceMention.create(
                analysis,
                new ExtractedPlace(
                        placeName, "", placeName, PlaceCategory.RESTAURANT, "", "evidence", ExtractionConfidence.HIGH),
                null);
        ReflectionTestUtils.setField(placeMention, "id", nextMentionId++);
        placeMention.markMismatch(isMarkedMismatch);
        return placeMention;
    }
}
