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
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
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

    // 미대조 묶음끼리: 영어 이름이 달라도 한국어 이름이 같으면 한 곳
    @Test
    void mergesUnmatchedGroupsWhenKoreanNameIsEqual() {
        PlaceMention firstMention =
                createNamedMention(createVideo(1L), "Seongsu-dong Cafe Street", "성수동 카페거리", null);
        PlaceMention secondMention = createNamedMention(createVideo(2L), "Seongsu Cafe Street", "성수동 카페거리", null);
        assertThat(firstMention.getPlaceKey()).isNotEqualTo(secondMention.getPlaceKey());

        WeeklyPlaceAggregation placeAggregation =
                weeklyPlaceAggregator.aggregatePlaces(List.of(firstMention, secondMention));

        assertThat(placeAggregation.rankedPlaces()).hasSize(1);
        TopPlace mergedPlace = placeAggregation.rankedPlaces().get(0);
        assertThat(mergedPlace.placeKey()).isEqualTo(firstMention.getPlaceKey());
        assertThat(mergedPlace.videoCount()).isEqualTo(2);
        assertThat(mergedPlace.isInVisitSeoul()).isFalse();
        // 저장된 집계 키는 그대로
        assertThat(secondMention.getPlaceKey()).isEqualTo("name:seongsucafestreet");
    }

    // 미대조 이름이 같은 주에 대조된 공식 장소 제목과 같으면 그 곳의 근거로 (찾지 못한 곳에 안 나옴)
    @Test
    void foldsUnmatchedMentionIntoMatchedOfficialPlaceWithSameTitle() {
        OfficialPlace officialPlace = OfficialPlace.create("000123");
        ReflectionTestUtils.setField(officialPlace, "titleKo", "N서울타워");
        ReflectionTestUtils.setField(officialPlace, "titleEn", "N Seoul Tower");
        PlaceMention matchedMention = createNamedMention(createVideo(1L), "N Seoul Tower", "N서울타워", officialPlace);
        PlaceMention unmatchedMention = createNamedMention(createVideo(2L), "N Seoul Tower", "남산타워", null);
        PlaceMention otherMention = createNamedMention(createVideo(3L), "Insadong", "인사동", null);

        WeeklyPlaceAggregation placeAggregation =
                weeklyPlaceAggregator.aggregatePlaces(List.of(unmatchedMention, otherMention, matchedMention));

        assertThat(placeAggregation.rankedPlaces()).extracting(TopPlace::placeKey)
                .containsExactlyInAnyOrder("official:000123", "name:insadong");
        TopPlace officialTopPlace = placeAggregation.rankedPlaces().stream()
                .filter(TopPlace::isInVisitSeoul)
                .findFirst()
                .orElseThrow();
        assertThat(officialTopPlace.displayName()).isEqualTo("N서울타워");
        assertThat(officialTopPlace.videoCount()).isEqualTo(2);
        assertThat(officialTopPlace.evidenceVideos()).extracting(EvidenceVideo::isMatchedInVideo)
                .containsExactly(true, false);
    }

    private PlaceMention createNamedMention(Video video, String nameEn, String nameKo, OfficialPlace officialPlace) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        PlaceMention placeMention = PlaceMention.create(
                analysis,
                new ExtractedPlace(nameEn, nameKo, nameEn, PlaceCategory.ATTRACTION, "", "evidence",
                        ExtractionConfidence.HIGH),
                officialPlace);
        ReflectionTestUtils.setField(placeMention, "id", nextMentionId++);
        return placeMention;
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
