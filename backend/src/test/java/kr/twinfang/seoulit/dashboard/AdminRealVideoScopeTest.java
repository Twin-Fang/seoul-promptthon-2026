package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.InspirationCandidate;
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
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import org.springframework.data.domain.PageRequest;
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


    // 홈 추천 후보: 요청 언어의 링크 영상 완전 성공 결과만, 장소 2곳 미만·의심 지시·불완전·오매칭은 제외, 공식 확인 수 순
    @Test
    void inspirationCandidatesKeepOnlyQualifiedAnalysesOrderedByOfficialPlaceCount() {
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-one-official", "ko", false, true, 3, 1, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-two-official", "ko", false, true, 2, 2, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-single-place", "ko", false, true, 1, 1, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-suspicious", "ko", true, true, 3, 3, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-partial", "ko", false, false, 3, 3, false);
        saveInspirationAnalysis(VideoPlatform.INSTAGRAM_CAPTION, "insp-caption", "ko", false, true, 3, 3, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-english", "en", false, true, 3, 3, false);
        saveInspirationAnalysis(VideoPlatform.YOUTUBE, "insp-mismatch", "ko", false, true, 2, 0, true);
        testEntityManager.flush();
        testEntityManager.clear();

        List<InspirationCandidate> candidates =
                analysisRepository.findInspirationCandidates("ko", 2, PageRequest.of(0, 10));

        assertThat(candidates).hasSize(2);
        assertThat(candidates).extracting(InspirationCandidate::officialPlaceCount).containsExactly(2L, 1L);
        assertThat(candidates).extracting(InspirationCandidate::placeCount).containsExactly(2L, 3L);
        assertThat(candidates.get(0).shareId()).isNotBlank();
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

    // 추천 후보 검사용 분석 (장소 mentionCount개 중 officialCount개는 공식 장소, 마지막 장소는 isLastMismatch면 오매칭 표시)
    private void saveInspirationAnalysis(
            VideoPlatform platform, String externalVideoId, String uiLanguage, boolean hasSuspiciousInstruction,
            boolean isFullResult, int mentionCount, int officialCount, boolean isLastMismatch) {
        Analysis analysis = analysisRepository.save(Analysis.create(
                saveVideo(platform, externalVideoId), uiLanguage, AnalysisStatus.SUCCEEDED, hasSuspiciousInstruction,
                false, 0, null, null));
        analysis.markReusable(externalVideoId + ":" + uiLanguage, isFullResult);
        analysis.attachResponseSnapshot("{}");
        for (int index = 0; index < mentionCount; index++) {
            OfficialPlace officialPlace = index < officialCount
                    ? testEntityManager.persist(OfficialPlace.create(externalVideoId + "-base-" + index))
                    : null;
            PlaceMention placeMention = placeMentionRepository.save(PlaceMention.create(
                    analysis,
                    new ExtractedPlace(externalVideoId + "-place-" + index, "", "", PlaceCategory.ATTRACTION, "",
                            "evidence", ExtractionConfidence.HIGH),
                    officialPlace));
            placeMention.markMismatch(isLastMismatch && index == mentionCount - 1);
        }
    }
}
