package kr.twinfang.seoulit.timeline;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.AnalysisResponseAssembler;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.PlaceMatchingOutcome;
import kr.twinfang.seoulit.analysis.PlaceMatchingPipeline;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.analysis.PlaceOutcome;
import kr.twinfang.seoulit.analysis.OfficialCategoryCorrector;
import kr.twinfang.seoulit.analysis.SavedAnalysisResultService;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.extraction.ExtractionConfidence;
import kr.twinfang.seoulit.extraction.PlaceCategory;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.sceneimage.SceneImageStorage;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.video.VideoUrlParser;
import org.junit.jupiter.api.Test;
import org.mockito.Answers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.autoconfigure.jackson.JacksonAutoConfiguration;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

// 저장 흐름 검사 (메모리 H2): 새 장소 저장 > 공유 조회에 타임라인 > 두 번째 요청은 재분석 없음
@DataJpaTest(properties = "spring.config.import=")
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ImportAutoConfiguration(JacksonAutoConfiguration.class)
@Import({AnalysisTimelineService.class, TimelineResultStore.class, TimelinePlaceMerger.class,
        SavedAnalysisResultService.class, OfficialCategoryCorrector.class, AnalysisResponseAssembler.class, CallLogRecorder.class,
        VideoUrlParser.class})
class AnalysisTimelineServiceTest {

    @Autowired private AnalysisTimelineService analysisTimelineService;
    @Autowired private SavedAnalysisResultService savedAnalysisResultService;
    @Autowired private VideoRepository videoRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private PlaceMentionRepository placeMentionRepository;

    @MockitoBean private TimelineService timelineService;
    @MockitoBean private PlaceMatchingPipeline placeMatchingPipeline;
    @MockitoBean private SceneImageStorage sceneImageStorage;
    @MockitoBean(answers = Answers.RETURNS_DEEP_STUBS) private SeoulitExpansionProperties expansionProperties;

    @Test
    void newPlaceIsStoredOnceAndLaterRequestsReuseTheSavedTimeline() {
        String shareId = saveAnalysisWithoutPlaces();
        ExtractedPlace place = new ExtractedPlace(
                "New Cafe", "", "", PlaceCategory.RESTAURANT, "", "New Cafe", ExtractionConfidence.HIGH);
        when(expansionProperties.fallback().analysisDeadlineSeconds()).thenReturn(25);
        when(timelineService.readTimeline(anyString(), anyString(), any())).thenReturn(
                new TimelineService.TimelineReading(
                        new AnalyzerResult("abcdefghijk", "title", 10, List.of()),
                        new MergedTimeline(
                                List.of(new MergedTimeline.MergedSegment(
                                        0, 10, "", "", List.of(), List.of("name:newcafe"), "image")),
                                List.of(new MergedTimeline.MergedPlace(
                                        "name:newcafe", place, List.of(new TimeRange(0, 10)))))));
        when(placeMatchingPipeline.matchAndEnrichPlaces(anyList(), anyString(), any(), any(), any())).thenReturn(
                new PlaceMatchingOutcome(
                        List.of(new PlaceOutcome(place, null, null, List.of(), null, null, List.of())),
                        RetrievalMode.KEYWORD_ONLY, null));

        when(sceneImageStorage.saveScenes(anyString(), anyList())).thenReturn(List.of("/api/scene-images/x/0"));

        AnalysisResponse first = CompletableFuture.supplyAsync(() -> analysisTimelineService.addTimeline(shareId))
                .join();
        AnalysisResponse second = analysisTimelineService.addTimeline(shareId);

        assertThat(first.status()).isEqualTo(AnalysisStatus.SUCCEEDED);
        assertThat(first.places()).hasSize(1);
        assertThat(first.timeline().segments().get(0).thumbnailBase64()).isEqualTo("image");
        assertThat(second.timeline().segments().get(0).thumbnailBase64()).isNull();
        assertThat(second.timeline().segments().get(0).imageUrl()).isEqualTo("/api/scene-images/x/0");
        assertThat(second.timeline().places().get(0).isFoundInVideo()).isTrue();
        assertThat(savedAnalysisResultService.findSharedResult(shareId).places()).hasSize(1);
        assertThat(placeMentionRepository.count()).isEqualTo(1);
        verify(timelineService, times(1)).readTimeline(anyString(), anyString(), any());
    }

    private String saveAnalysisWithoutPlaces() {
        Video video = videoRepository.save(Video.create(
                new CollectedVideo(VideoPlatform.YOUTUBE, "abcdefghijk",
                        "https://www.youtube.com/shorts/abcdefghijk", "title", null, null, null, null, null, null,
                        Instant.now(), false, ""),
                VideoSource.SUBMITTED));
        Analysis analysis = analysisRepository.save(Analysis.create(
                video, "en", AnalysisStatus.NO_PLACE, false, true, 10, RetrievalMode.KEYWORD_ONLY, null));
        savedAnalysisResultService.saveResponseSnapshot(new AnalysisResponse(
                analysis.getId(), AnalysisStatus.NO_PLACE,
                new AnalysisResponse.VideoSummary("YOUTUBE", "abcdefghijk",
                        "https://www.youtube.com/shorts/abcdefghijk", "title", null, null, false),
                false, 10, List.of(), List.of(), null, "KEYWORD_ONLY", null, analysis.getShareId(),
                OffsetDateTime.now(), false, List.of(), null, "en"));
        return analysis.getShareId();
    }
}
