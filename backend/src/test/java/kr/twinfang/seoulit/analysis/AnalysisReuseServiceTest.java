package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.DuplicateRequestFilter;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoPlatform;
import kr.twinfang.seoulit.video.VideoRepository;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.video.VideoUrlParser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.autoconfigure.jackson.JacksonAutoConfiguration;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

// 저장 결과 재사용 검사 (메모리 H2): 적중 시 엔진 미실행, 반복 요청 1번 계산, 상한 초과 429
@DataJpaTest(properties = "spring.config.import=")
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ImportAutoConfiguration(JacksonAutoConfiguration.class)
@Import({SavedAnalysisResultService.class, OfficialCategoryCorrector.class, VideoUrlParser.class})
class AnalysisReuseServiceTest {

    private static final String SHORTS_URL = "https://www.youtube.com/shorts/";

    @Autowired private SavedAnalysisResultService savedAnalysisResultService;
    @Autowired private VideoRepository videoRepository;
    @Autowired private AnalysisRepository analysisRepository;
    @Autowired private VideoUrlParser videoUrlParser;
    @MockitoBean private RealtimeRefresher realtimeRefresher;

    private final AtomicInteger engineRunCount = new AtomicInteger();
    private AnalysisReuseService analysisReuseService;

    @BeforeEach
    void createService() {
        org.mockito.Mockito.when(realtimeRefresher.refresh(org.mockito.ArgumentMatchers.any()))
                .thenAnswer(invocation -> invocation.getArgument(0));
        analysisReuseService = new AnalysisReuseService(
                savedAnalysisResultService, analysisRepository, realtimeRefresher,
                new AnalysisCostLimiter(Clock.systemUTC(), 1, 100),
                new DuplicateRequestFilter(Clock.systemUTC(), 600), videoUrlParser,
                ExpansionPropertiesFixture.create());
    }

    @Test
    void secondRequestForSameVideoDoesNotRunTheEngineAndIsCountedOncePerClient() {
        AnalysisCommand command = command("aaaaaaaaaaa", null);

        analysisReuseService.reuseOrRun(command, "first", engine("aaaaaaaaaaa"));
        AnalysisResponse cached = analysisReuseService.reuseOrRun(command, "first", engine("aaaaaaaaaaa"));
        analysisReuseService.reuseOrRun(command, "second", engine("aaaaaaaaaaa"));
        analysisReuseService.reuseOrRun(command, "second", engine("aaaaaaaaaaa"));

        assertThat(engineRunCount).hasValue(1);
        assertThat(cached.isCachedResult()).isTrue();
        // 처음 1 + 두 번째 클라이언트 1 (같은 클라이언트의 반복은 세지 않음)
        assertThat(analysisRepository.findById(cached.analysisId()).orElseThrow().getRequestCount()).isEqualTo(2);
    }

    @Test
    void overTheLimitNewInputIsRejectedWith429ButSavedResultStillAnswers() {
        analysisReuseService.reuseOrRun(command("bbbbbbbbbbb", null), "client", engine("bbbbbbbbbbb"));

        assertThatThrownBy(() -> analysisReuseService.reuseOrRun(
                command("ccccccccccc", null), "client", engine("ccccccccccc")))
                .isInstanceOfSatisfying(SeoulitException.class, exception -> {
                    assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.ANALYSIS_LIMIT_REACHED);
                    assertThat(exception.getErrorCode().getHttpStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                });
        assertThat(analysisReuseService.reuseOrRun(command("bbbbbbbbbbb", null), "client", engine("bbbbbbbbbbb"))
                .isCachedResult()).isTrue();
        assertThat(engineRunCount).hasValue(1);
    }

    @Test
    void addedCaptionUsesItsOwnKey() {
        assertThat(AnalysisInputKey.build("abcdefghijk", "en", "my  caption "))
                .isEqualTo(AnalysisInputKey.build("abcdefghijk", "en", "my caption"))
                .isNotEqualTo(AnalysisInputKey.build("abcdefghijk", "en", null));
    }

    @Test
    void concurrentSameInputRunsTheEngineOnce() throws Exception {
        AnalysisCommand command = command("ddddddddddd", null);
        CountDownLatch engineStarted = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        Supplier<AnalysisResponse> slowEngine = () -> {
            engineStarted.countDown();
            await(release);
            return engine("ddddddddddd").get();
        };

        CompletableFuture<AnalysisResponse> first = CompletableFuture.supplyAsync(
                () -> analysisReuseService.reuseOrRun(command, "first", slowEngine));
        await(engineStarted);
        CompletableFuture<AnalysisResponse> second = CompletableFuture.supplyAsync(
                () -> analysisReuseService.reuseOrRun(command, "second", slowEngine));
        Thread.sleep(200);
        release.countDown();

        assertThat(second.get(5, TimeUnit.SECONDS).analysisId()).isEqualTo(first.get().analysisId());
        assertThat(engineRunCount).hasValue(1);
    }

    private static void await(CountDownLatch latch) {
        try {
            assertThat(latch.await(5, TimeUnit.SECONDS)).isTrue();
        } catch (InterruptedException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private AnalysisCommand command(String videoId, String captionText) {
        return AnalysisCommand.createForTravelerSubmission(SHORTS_URL + videoId, captionText, "en");
    }

    // 엔진 대역: 분석 행과 응답 저장
    private Supplier<AnalysisResponse> engine(String videoId) {
        return () -> {
            engineRunCount.incrementAndGet();
            Video video = videoRepository.save(Video.create(
                    new CollectedVideo(VideoPlatform.YOUTUBE, videoId, SHORTS_URL + videoId, "title", null, null,
                            null, null, null, null, null, false, ""),
                    VideoSource.SUBMITTED));
            Analysis analysis = Analysis.create(
                    video, "en", AnalysisStatus.NO_PLACE, false, true, 10, RetrievalMode.KEYWORD_ONLY, null);
            analysis.markReusable(AnalysisInputKey.build(videoId, "en"), true);
            analysisRepository.save(analysis);
            AnalysisResponse response = new AnalysisResponse(
                    analysis.getId(), AnalysisStatus.NO_PLACE,
                    new AnalysisResponse.VideoSummary("YOUTUBE", videoId, SHORTS_URL + videoId, "title", null, null,
                            false),
                    false, 10, List.of(), List.of(), null, "KEYWORD_ONLY", null, analysis.getShareId(),
                    OffsetDateTime.now(), false, List.of(), null, "en");
            savedAnalysisResultService.saveResponseSnapshot(response);
            return response;
        };
    }
}
