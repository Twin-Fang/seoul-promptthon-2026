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

// 같은 영상 안 같은 가게 합치기 (#406): 운영 영상 100(일본어 명동 쇼츠)의 실제 이름 조합을 고정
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
    void keepsDifferentOfficialPlacesOfSameBrand() {
        Video video = createVideo(100L);
        List<PlaceMention> mentions = List.of(
                createMention(video, "Olive Young Central Myeongdong Town", "", "オリーブヤング セントラル明洞タウン",
                        createOfficialPlace("tour-4009452")),
                createMention(video, "Olive Young Central Myeongdong", "올리브영 명동 센트럴",
                        "オリブヤングセントラルミョンドン10", createOfficialPlace("tour-3305662")),
                createMention(video, "Olive Young", "올리브영", "OLIVE YOUNG", createOfficialPlace("tour-3305676")));

        assertThat(WeeklyPlaceGroupMerger.mergeSamePlaces(mentions)).hasSize(3);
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
        Analysis analysis = Analysis.create(video, "ja", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        return PlaceMention.create(
                analysis,
                new ExtractedPlace(nameOriginal, nameKo, nameEn, PlaceCategory.SHOPPING, "Myeongdong", "evidence",
                        ExtractionConfidence.HIGH),
                officialPlace);
    }
}
