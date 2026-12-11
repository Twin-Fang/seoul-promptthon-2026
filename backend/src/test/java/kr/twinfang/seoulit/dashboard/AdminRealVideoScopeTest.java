package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.calllog.CallLog;
import kr.twinfang.seoulit.calllog.CallLogRepository;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.util.ReflectionTestUtils;

// 관리자 집계 범위 검사 (메모리 H2): 글 붙여 넣기 입력(INSTAGRAM_CAPTION)은 모든 집계 조회에서 빠지고 YouTube 영상만 센다
@DataJpaTest(properties = "spring.config.import=")
class AdminRealVideoScopeTest {

    private static final Instant NOW = Instant.now();
    private static final Instant RANGE_START = NOW.minus(1, ChronoUnit.DAYS);
    private static final Instant RANGE_END = NOW.plus(1, ChronoUnit.DAYS);
    private static final Instant SINCE = NOW.minus(90, ChronoUnit.DAYS);

    @Autowired private PlaceMentionRepository placeMentionRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private VideoRepository videoRepository;
    @Autowired private CallLogRepository callLogRepository;
    @Autowired private TestEntityManager testEntityManager;

    @BeforeEach
    void saveLinkedVideoAndCaptionInput() {
        Analysis linkedAnalysis = saveAnalysis(saveVideo(VideoPlatform.YOUTUBE, "linked"));
        Analysis captionAnalysis = saveAnalysis(saveVideo(VideoPlatform.INSTAGRAM_CAPTION, "caption"));
        saveMention(linkedAnalysis, "linked-place");
        saveMention(captionAnalysis, "caption-place");
        callLogRepository.save(CallLog.from(tokenRecord(100, 10), linkedAnalysis.getId()));
        callLogRepository.save(CallLog.from(tokenRecord(7000, 700), captionAnalysis.getId()));
        testEntityManager.flush();
        testEntityManager.clear();
    }

    @Test
    void weeklyAnalysesExcludeCaptionInput() {
        List<Analysis> analyses = analysisRepository.findCompletedInRange(RANGE_START, RANGE_END);

        assertThat(analyses).extracting(analysis -> analysis.getVideo().getExternalVideoId())
                .containsExactly("linked");
    }

    @Test
    void weeklyMentionsExcludeCaptionInput() {
        List<PlaceMention> placeMentions = placeMentionRepository.findCompletedMentionsInRange(RANGE_START, RANGE_END);

        assertThat(placeMentions).extracting(PlaceMention::getNameOriginal).containsExactly("linked-place");
    }

    @Test
    void operatorMentionsExcludeCaptionInput() {
        List<PlaceMention> placeMentions = placeMentionRepository.findCompletedMentionsSince(SINCE);

        assertThat(placeMentions).extracting(PlaceMention::getNameOriginal).containsExactly("linked-place");
    }

    @Test
    void operatorVideoCountExcludesCaptionInput() {
        assertThat(analysisRepository.countDistinctVideosSince(SINCE)).isEqualTo(1);
    }

    @Test
    void weeklyTokenSumExcludesCaptionInput() {
        Object[] tokenSums = callLogRepository.sumTokensOfCompletedAnalyses(RANGE_START, RANGE_END).get(0);

        assertThat(((Number) tokenSums[0]).longValue()).isEqualTo(100);
        assertThat(((Number) tokenSums[1]).longValue()).isEqualTo(10);
    }

    @Test
    void onlyYoutubePlatformIsLinkedVideo() {
        assertThat(VideoPlatform.YOUTUBE.isLinkedVideo()).isTrue();
        assertThat(VideoPlatform.INSTAGRAM_CAPTION.isLinkedVideo()).isFalse();
    }

    private CallRecord tokenRecord(long inputTokens, long outputTokens) {
        return CallRecord.createSucceededWithTokens(PipelineStep.S2, "extract", 1, 1, inputTokens, outputTokens);
    }

    private Video saveVideo(VideoPlatform platform, String externalVideoId) {
        return videoRepository.save(Video.create(
                new CollectedVideo(platform, externalVideoId, null, "title", null, null, null, null, null,
                        null, NOW, false, ""),
                VideoSource.SUBMITTED));
    }

    private Analysis saveAnalysis(Video video) {
        Analysis analysis = Analysis.create(video, "en", AnalysisStatus.SUCCEEDED, false, false, 0, null, null);
        ReflectionTestUtils.setField(analysis, "createdAt", NOW);
        return analysisRepository.save(analysis);
    }

    private void saveMention(Analysis analysis, String placeName) {
        placeMentionRepository.save(PlaceMention.create(
                analysis,
                new ExtractedPlace(placeName, "", "", PlaceCategory.ATTRACTION, "", "evidence", ExtractionConfidence.HIGH),
                null));
    }
}
