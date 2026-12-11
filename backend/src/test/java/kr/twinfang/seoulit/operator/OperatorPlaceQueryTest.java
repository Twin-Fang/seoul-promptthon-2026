package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import kr.twinfang.seoulit.visitseoul.OfficialPlaceRepository;
import org.hibernate.Hibernate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.util.ReflectionTestUtils;

// 최근 기간 조회 검사 (메모리 H2): 영상 게시일(없으면 분석일) 기준, 실패 분석 제외
@DataJpaTest(properties = "spring.config.import=")
class OperatorPlaceQueryTest {

    private static final Instant NOW = Instant.now();
    private static final Instant SINCE = NOW.minus(90, ChronoUnit.DAYS);
    private static final Instant LONG_AGO = NOW.minus(200, ChronoUnit.DAYS);

    @Autowired private PlaceMentionRepository placeMentionRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private VideoRepository videoRepository;
    @Autowired private OfficialPlaceRepository officialPlaceRepository;
    @Autowired private TestEntityManager testEntityManager;

    @Test
    void findsMentionsByPublishDateAndFallsBackToAnalysisDate() {
        // 게시일이 기간 안
        saveMention(saveAnalysis(saveVideo("recent", NOW), AnalysisStatus.SUCCEEDED, LONG_AGO), "recent");
        // 게시일 없음 > 분석일이 기간 안
        saveMention(saveAnalysis(saveVideo("undated", null), AnalysisStatus.SUCCEEDED, NOW), "undated");
        // 게시일이 기간 밖 (분석은 최근)
        saveMention(saveAnalysis(saveVideo("old", LONG_AGO), AnalysisStatus.SUCCEEDED, NOW), "old");
        // 게시일 없고 분석일도 기간 밖
        saveMention(saveAnalysis(saveVideo("old-undated", null), AnalysisStatus.SUCCEEDED, LONG_AGO), "old-undated");
        saveMention(saveAnalysis(saveVideo("failed", NOW), AnalysisStatus.FAILED, NOW), "failed");
        testEntityManager.flush();
        testEntityManager.clear();

        List<PlaceMention> placeMentions = placeMentionRepository.findCompletedMentionsSince(SINCE);

        assertThat(placeMentions).extracting(PlaceMention::getNameOriginal).containsExactly("recent", "undated");
    }

    @Test
    void fetchesAnalysisVideoAndOfficialPlaceTogether() {
        OfficialPlace officialPlace = officialPlaceRepository.save(OfficialPlace.create("000123"));
        Analysis analysis = saveAnalysis(saveVideo("linked", NOW), AnalysisStatus.SUCCEEDED, NOW);
        placeMentionRepository.save(PlaceMention.create(analysis, createExtractedPlace("linked"), officialPlace));
        saveMention(analysis, "unlinked");
        testEntityManager.flush();
        testEntityManager.clear();

        List<PlaceMention> placeMentions = placeMentionRepository.findCompletedMentionsSince(SINCE);

        assertThat(placeMentions).hasSize(2).allSatisfy(placeMention -> {
            assertThat(Hibernate.isInitialized(placeMention.getAnalysis())).isTrue();
            assertThat(Hibernate.isInitialized(placeMention.getAnalysis().getVideo())).isTrue();
            assertThat(Hibernate.isInitialized(placeMention.getOfficialPlace())).isTrue();
        });
    }

    @Test
    void countsEachVideoOnceWithTheSameConditions() {
        Video analyzedTwice = saveVideo("twice", NOW);
        saveAnalysis(analyzedTwice, AnalysisStatus.SUCCEEDED, NOW);
        saveAnalysis(analyzedTwice, AnalysisStatus.SUCCEEDED, NOW);
        saveAnalysis(saveVideo("no-place", null), AnalysisStatus.NO_PLACE, NOW);
        saveAnalysis(saveVideo("old", LONG_AGO), AnalysisStatus.SUCCEEDED, NOW);
        saveAnalysis(saveVideo("old-undated", null), AnalysisStatus.SUCCEEDED, LONG_AGO);
        saveAnalysis(saveVideo("failed", NOW), AnalysisStatus.FAILED, NOW);
        testEntityManager.flush();

        assertThat(analysisRepository.countDistinctVideosSince(SINCE)).isEqualTo(2);
    }

    private Video saveVideo(String externalVideoId, Instant publishedAt) {
        return videoRepository.save(Video.create(
                new CollectedVideo(VideoPlatform.YOUTUBE, externalVideoId, null, "title", null, null, null, null, null,
                        null, publishedAt, false, ""),
                VideoSource.COLLECTED));
    }

    private Analysis saveAnalysis(Video video, AnalysisStatus status, Instant createdAt) {
        Analysis analysis = Analysis.create(video, "en", status, false, false, 0, null, null);
        ReflectionTestUtils.setField(analysis, "createdAt", createdAt);
        return analysisRepository.save(analysis);
    }

    private void saveMention(Analysis analysis, String placeName) {
        placeMentionRepository.save(PlaceMention.create(analysis, createExtractedPlace(placeName), null));
    }

    private ExtractedPlace createExtractedPlace(String placeName) {
        return new ExtractedPlace(
                placeName, "", "", PlaceCategory.ATTRACTION, "", "evidence", ExtractionConfidence.HIGH);
    }
}
