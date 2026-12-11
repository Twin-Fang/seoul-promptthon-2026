package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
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

class OperatorPlaceCollectorTest {

    private static final long VIEW_COUNT = 1_000L;
    // 서울 시간으로는 다음 날
    private static final Instant PUBLISHED_AT = Instant.parse("2026-11-30T16:00:00Z");

    private final OperatorPlaceCollector operatorPlaceCollector = new OperatorPlaceCollector();

    @Test
    void sumsViewsOncePerVideo() {
        Video video = createVideo(1L, VIEW_COUNT);

        List<OperatorPlace> places = operatorPlaceCollector.collect(
                List.of(createMention(video, "감꽃당"), createMention(video, "감꽃당")));

        assertThat(places).singleElement().satisfies(place -> {
            assertThat(place.videoCount()).isEqualTo(1);
            assertThat(place.viewCount()).isEqualTo(1_000L);
            assertThat(place.videoIds()).containsExactly(1L);
            assertThat(place.videos()).hasSize(1);
        });
    }

    @Test
    void dropsVideoPlacePairMarkedAsMismatch() {
        Video video = createVideo(1L, VIEW_COUNT);
        PlaceMention markedMention = createMention(video, "감꽃당");
        markedMention.markMismatch(true);

        List<OperatorPlace> places =
                operatorPlaceCollector.collect(List.of(createMention(video, "감꽃당"), markedMention));

        assertThat(places).isEmpty();
    }

    @Test
    void toleratesMissingViewCountPublishDateAndLanguage() {
        Video video = createVideo(1L, null, null, null);
        PlaceMention mention = createMention(video, "감꽃당");
        ReflectionTestUtils.setField(mention.getAnalysis(), "createdAt", PUBLISHED_AT);

        OperatorPlace place = operatorPlaceCollector.collect(List.of(mention)).get(0);

        assertThat(place.viewCount()).isZero();
        assertThat(place.videos().get(0).viewCount()).isNull();
        assertThat(place.videos().get(0).language()).isNull();
        assertThat(place.videos().get(0).publishedOn()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(place.videoCountByLanguage()).containsEntry("unknown", 1);
    }

    @Test
    void countsVideosByLanguageAndKeepsVideoDetails() {
        OperatorPlace place = operatorPlaceCollector.collect(List.of(
                        createMention(createVideo(1L, VIEW_COUNT), "감꽃당"),
                        createMention(createVideo(2L, 500L, "ja", PUBLISHED_AT), "감꽃당"),
                        createMention(createVideo(3L, null), "감꽃당")))
                .get(0);

        assertThat(place.viewCount()).isEqualTo(1_500L);
        assertThat(place.videoCount()).isEqualTo(3);
        assertThat(place.videoCountByLanguage()).containsEntry("en", 2).containsEntry("ja", 1);
        assertThat(place.videos().get(1)).isEqualTo(new OperatorPlace.OperatorVideo(
                2L, "Title 2", "https://youtu.be/video-2", "channel", 500L, "ja", LocalDate.of(2026, 12, 1), "evidence"));
    }

    @Test
    void putsOfficialTitlesFirstInNames() {
        OfficialPlace officialPlace = createOfficialPlace("남산서울타워", "Namsan Seoul Tower");
        List<PlaceMention> placeMentions = List.of(
                createMention(createVideo(1L, VIEW_COUNT), "N Seoul Tower", "N서울타워", "N타워", officialPlace),
                createMention(createVideo(2L, VIEW_COUNT), "Namsan Tower", "남산타워", "南山タワー", officialPlace));

        OperatorPlace place = operatorPlaceCollector.collect(placeMentions).get(0);

        assertThat(place.names()).startsWith("남산서울타워").contains("N서울타워").hasSizeLessThanOrEqualTo(5);
        assertThat(place.names())
                .containsExactly("남산서울타워", "Namsan Seoul Tower", "N서울타워", "남산타워", "N Seoul Tower");
        assertThat(place.displayName()).isEqualTo("남산서울타워");
        assertThat(place.officialContentId()).isEqualTo("000123");
    }

    @Test
    void fallsBackToExtractedNameWhenNotLinkedToOfficialPlace() {
        OperatorPlace place = operatorPlaceCollector
                .collect(List.of(createMention(createVideo(1L, VIEW_COUNT), "Gamkkotdang", "", "Gamkkotdang", null)))
                .get(0);

        assertThat(place.displayName()).isEqualTo("Gamkkotdang");
        assertThat(place.names()).containsExactly("Gamkkotdang");
        assertThat(place.officialContentId()).isNull();
        assertThat(place.areaHint()).isNull();
        assertThat(place.category()).isEqualTo("restaurant");
        assertThat(place.evidence()).isEqualTo("evidence");
        assertThat(place.placeKey()).isEqualTo("name:gamkkotdang");
    }

    // 대조가 틀렸다고 표시한 영상의 공식 장소는 남은 영상의 장소에 붙이지 않음
    @Test
    void ignoresOfficialPlaceOfMismatchMarkedPair() {
        OfficialPlace officialPlace = createOfficialPlace("남산서울타워", "Namsan Seoul Tower");
        PlaceMention markedMention = createMention(
                createVideo(1L, VIEW_COUNT), "Namsan Seoul Tower", "남산서울타워", "남산서울타워", officialPlace);
        markedMention.markMismatch(true);
        PlaceMention unmatchedMention = createMention(
                createVideo(2L, VIEW_COUNT), "Namsan Seoul Tower", "남산타워", "남산타워", null);

        OperatorPlace place = operatorPlaceCollector.collect(List.of(markedMention, unmatchedMention)).get(0);

        assertThat(place.officialContentId()).isNull();
        assertThat(place.displayName()).isEqualTo("남산타워");
        assertThat(place.videoIds()).containsExactly(2L);
    }

    @Test
    void sortsByViewCountDescending() {
        List<OperatorPlace> places = operatorPlaceCollector.collect(List.of(
                createMention(createVideo(1L, 10L), "적게"),
                createMention(createVideo(2L, 9_000L), "많이")));

        assertThat(places).extracting(OperatorPlace::displayName).containsExactly("많이", "적게");
    }

    private static OfficialPlace createOfficialPlace(String titleKo, String titleEn) {
        OfficialPlace officialPlace = OfficialPlace.create("000123");
        ReflectionTestUtils.setField(officialPlace, "titleKo", titleKo);
        ReflectionTestUtils.setField(officialPlace, "titleEn", titleEn);
        return officialPlace;
    }

    private static Video createVideo(long videoId, Long viewCount) {
        return createVideo(videoId, viewCount, "en", PUBLISHED_AT);
    }

    private static Video createVideo(long videoId, Long viewCount, String language, Instant publishedAt) {
        Video video = Video.create(
                new CollectedVideo(
                        VideoPlatform.YOUTUBE, "video-" + videoId, "https://youtu.be/video-" + videoId,
                        "Title " + videoId, "channel", null, language, viewCount, null, null, publishedAt, true, ""),
                VideoSource.COLLECTED);
        ReflectionTestUtils.setField(video, "id", videoId);
        return video;
    }

    private static PlaceMention createMention(Video video, String placeName) {
        return createMention(video, "", "", placeName, null);
    }

    private static PlaceMention createMention(
            Video video, String nameEn, String nameKo, String nameOriginal, OfficialPlace officialPlace) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        return PlaceMention.create(
                analysis,
                new ExtractedPlace(nameOriginal, nameKo, nameEn, PlaceCategory.RESTAURANT, "", "evidence",
                        ExtractionConfidence.HIGH),
                officialPlace);
    }
}
