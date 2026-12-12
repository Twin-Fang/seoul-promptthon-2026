package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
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

// 같은 영상 안 같은 가게·같은 체인 합치기 (#406): 운영 영상 100(일본어 명동 쇼츠)의 실제 이름 조합을 고정
class SameVideoStoreGroupMergerTest {

    @Test
    void mergesBranchlessAndBranchNamesOfSameStoreInOneVideo() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Musinsa Standard Myeongdong Central", "", "musinsa standard 明洞中央店", null),
                createMention(video, "Musinsa Standard Myeongdong Jungang", "무신사 스탠다드 명동중앙",
                        "musinsa standard", null));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(1);
    }

    @Test
    void mergesNamesThatDifferOnlyByBracketAlias() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Chaakan Seoul Myeongdong", "", "チャカン靴(CHAAKAN) ソウル明洞店", null),
                createMention(video, "CHAAKAN Myeongdong", "차칸 명동점", "チャカン靴 ソウル明洞店", null));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(1);
    }

    @Test
    void mergesDifferentOfficialBranchesOfSameChainInOneVideo() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Olive Young Central Myeongdong Town", "", "オリーブヤング セントラル明洞タウン",
                        createOfficialPlace("tour-4009452")),
                createMention(video, "Olive Young Central Myeongdong", "올리브영 명동 센트럴",
                        "オリブヤングセントラルミョンドン10", createOfficialPlace("tour-3305662")),
                createMention(video, "Olive Young", "올리브영", "OLIVE YOUNG", createOfficialPlace("tour-3305676")));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(1);
    }

    @Test
    void keepsSameChainBranchesInDifferentVideos() {
        List<PlaceMention> mentions = List.of(
                createMention(createVideo(1L), "Olive Young Central Myeongdong", "올리브영 명동 센트럴", "OLIVE YOUNG 1",
                        createOfficialPlace("tour-3305662")),
                createMention(createVideo(2L), "Olive Young", "올리브영", "OLIVE YOUNG 2",
                        createOfficialPlace("tour-3305676")));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(2);
    }

    @Test
    void keepsDifferentBrandsInOneVideo() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Olive Young Myeongdong", "올리브영 명동점", "OLIVE YOUNG", createOfficialPlace("tour-1")),
                createMention(video, "Daiso Myeongdong", "다이소 명동점", "DAISO", createOfficialPlace("tour-2")));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(2);
    }

    @Test
    void keepsAttractionsWhoseNamesShareOnlyTheStart() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Gyeongbokgung Palace", "경복궁", "景福宮", createOfficialPlace("tour-1"),
                        PlaceCategory.ATTRACTION),
                createMention(video, "Gyeongbokgung Palace Museum", "경복궁 박물관", "景福宮博物館", createOfficialPlace("tour-2"),
                        PlaceCategory.ATTRACTION));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(2);
    }

    @Test
    void keepsSameNameInDifferentVideos() {
        List<PlaceMention> mentions = List.of(
                createMention(createVideo(1L), "Musinsa Standard Gangnam", "", "musinsa standard 江南店", null),
                createMention(createVideo(2L), "Musinsa Standard", "", "musinsa standard", null));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(2);
    }

    @Test
    void keepsAmbiguousBranchlessNameThatFitsTwoBranches() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Musinsa Standard Gangnam", "", "musinsa standard 江南店", null),
                createMention(video, "Musinsa Standard Myeongdong", "", "musinsa standard 明洞店", null),
                createMention(video, "Musinsa Standard", "", "musinsa standard", null));

        Map<String, List<PlaceMention>> merged = WeeklyPlaceGroupMerger.mergeSamePlaces(mentions);

        assertThat(merged).hasSize(3);
    }

    // 한 글자 차이 (#457): 같은 영상, 둘 다 공식 장소 없음, 긴 이름만 합침
    @Test
    void mergesUnofficialNamesDifferingByOneLetterInOneVideo() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "", "포스톤주", "포스톤주", null),
                createMention(video, "", "포스톤즈", "포스톤즈", null));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(1);
    }

    @Test
    void keepsOneLetterDifferenceInDifferentVideosOrWithOfficialPlaceOrShortOrDigits() {
        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(List.of(
                createMention(createVideo(1L), "", "포스톤주", "포스톤주", null),
                createMention(createVideo(2L), "", "포스톤즈", "포스톤즈", null)))).hasSize(2);
        Video video = createVideo(3L);
        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(List.of(
                createMention(video, "", "포스톤주", "포스톤주", createOfficialPlace("tour-1")),
                createMention(video, "", "포스톤즈", "포스톤즈", null)))).hasSize(2);
        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(List.of(
                createMention(video, "", "카페온", "카페온", null),
                createMention(video, "", "카페인", "카페인", null)))).hasSize(2);
        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(List.of(
                createMention(video, "", "카페 1호", "카페 1호", null),
                createMention(video, "", "카페 2호", "카페 2호", null)))).hasSize(2);
        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(List.of(
                createMention(video, "", "스타벅스 성수점", "스타벅스 성수점", null),
                createMention(video, "", "스타벅스 성동점", "스타벅스 성동점", null)))).hasSize(2);
    }

    private static Video createVideo(long videoId) {
        Video video = Video.create(
                new CollectedVideo(
                        VideoPlatform.YOUTUBE, "video-" + videoId, "https://youtu.be/video-" + videoId,
                        "Title " + videoId, "channel", null, "ja", 1_000L, null, null,
                        java.time.Instant.parse("2026-12-01T00:00:00Z"), true, ""),
                VideoSource.COLLECTED);
        ReflectionTestUtils.setField(video, "id", videoId);
        return video;
    }

    private static OfficialPlace createOfficialPlace(String baseId) {
        return OfficialPlace.create(baseId);
    }

    private static PlaceMention createMention(
            Video video, String nameEn, String nameKo, String nameOriginal, OfficialPlace officialPlace) {
        return createMention(video, nameEn, nameKo, nameOriginal, officialPlace, PlaceCategory.SHOPPING);
    }

    private static PlaceMention createMention(
            Video video, String nameEn, String nameKo, String nameOriginal, OfficialPlace officialPlace,
            PlaceCategory category) {
        Analysis analysis = Analysis.create(video, "ja", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        return PlaceMention.create(
                analysis,
                new ExtractedPlace(nameOriginal, nameKo, nameEn, category, "Myeongdong", "evidence",
                        ExtractionConfidence.HIGH),
                officialPlace);
    }
}
