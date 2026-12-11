package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.Optional;
import java.util.function.Supplier;
import kr.twinfang.seoulit.common.AnalysisCostLimiter;
import kr.twinfang.seoulit.common.DuplicateRequestFilter;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.video.VideoTextCollector;
import kr.twinfang.seoulit.video.VideoUrlParser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 여행자 분석의 바깥 계층: 저장 결과 확인 > (없으면) 호출 상한 확인 > 엔진 실행. 같은 입력의 동시 요청은 1건
 * 저장 결과를 돌려주면 YouTube·LLM·분석 서버를 부르지 않고 실시간 값만 새로 붙임
 */
@Slf4j
@Service
public class AnalysisReuseService {

    // 데이터 서버 실패·규칙 대체가 섞인 결과의 재사용 시간 (2분)
    private static final int PARTIAL_RESULT_REUSE_SECONDS = 120;

    private final SavedAnalysisResultService savedAnalysisResultService;
    private final AnalysisRepository analysisRepository;
    private final RealtimeRefresher realtimeRefresher;
    private final AnalysisCostLimiter analysisCostLimiter;
    private final DuplicateRequestFilter duplicateRequestFilter;
    private final VideoUrlParser videoUrlParser;
    private final SeoulitExpansionProperties expansionProperties;
    private final SingleFlight<AnalysisResponse> singleFlight = new SingleFlight<>();

    public AnalysisReuseService(
            SavedAnalysisResultService savedAnalysisResultService, AnalysisRepository analysisRepository,
            RealtimeRefresher realtimeRefresher, AnalysisCostLimiter analysisCostLimiter,
            DuplicateRequestFilter duplicateRequestFilter, VideoUrlParser videoUrlParser,
            SeoulitExpansionProperties expansionProperties) {
        this.savedAnalysisResultService = savedAnalysisResultService;
        this.analysisRepository = analysisRepository;
        this.realtimeRefresher = realtimeRefresher;
        this.analysisCostLimiter = analysisCostLimiter;
        this.duplicateRequestFilter = duplicateRequestFilter;
        this.videoUrlParser = videoUrlParser;
        this.expansionProperties = expansionProperties;
    }

    /**
     * clientKey: 클라이언트 해시 (MCP처럼 모르면 null)
     */
    public AnalysisResponse reuseOrRun(
            AnalysisCommand analysisCommand, String clientKey, Supplier<AnalysisResponse> engineRun) {
        Optional<String> inputKey = findInputKey(analysisCommand);
        // 입력이 없거나 읽을 수 없는 링크: 엔진의 검증 오류에 맡김
        if (inputKey.isEmpty()) {
            return engineRun.get();
        }
        return singleFlight.run(
                inputKey.get(),
                () -> findReusableResult(inputKey.get(), clientKey).orElseGet(() -> {
                    analysisCostLimiter.acquire(clientKey);
                    // 방금 센 요청: 바로 이어지는 재요청은 더 세지 않음
                    duplicateRequestFilter.isFirstRequest(clientKey, inputKey.get());
                    return engineRun.get();
                }),
                AnalysisResponse::toCachedResult);
    }

    private Optional<String> findInputKey(AnalysisCommand analysisCommand) {
        String url = analysisCommand.collectRequest().url();
        String captionText = analysisCommand.collectRequest().captionText();
        boolean hasCaption = captionText != null && !captionText.isBlank();
        Optional<String> videoId = videoUrlParser.parseVideoId(url)
                .or(() -> hasCaption
                        ? Optional.of(VideoTextCollector.buildCaptionVideoId(captionText))
                        : Optional.empty());
        return videoId.map(id -> AnalysisInputKey.build(id, analysisCommand.uiLanguage(), captionText));
    }

    // 만료 전 저장 결과 > 요청 수 기록 > 실시간 값 새로 붙이기
    private Optional<AnalysisResponse> findReusableResult(String inputKey, String clientKey) {
        int fullReuseSeconds = expansionProperties.fallback().recentResultReuseSeconds();
        return savedAnalysisResultService.findLatestByInputKey(inputKey)
                .filter(savedResult -> SavedResultPolicy.isRecentEnoughToReuse(
                        true, savedResult.analysis().getCreatedAt(), Instant.now(),
                        savedResult.analysis().isFullResult()
                                ? fullReuseSeconds
                                : Math.min(fullReuseSeconds, PARTIAL_RESULT_REUSE_SECONDS)))
                .map(savedResult -> {
                    log.info("[analysis] reused : saved result id={}", savedResult.analysis().getId());
                    if (duplicateRequestFilter.isFirstRequest(clientKey, inputKey)) {
                        analysisRepository.recordTravelerRequest(savedResult.analysis().getId());
                    }
                    return realtimeRefresher.refresh(savedResult.cachedResponse());
                });
    }
}
