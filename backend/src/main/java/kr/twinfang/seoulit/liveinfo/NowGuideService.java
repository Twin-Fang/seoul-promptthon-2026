package kr.twinfang.seoulit.liveinfo;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 지금 상황 안내: city-now 조회 > 보관 확인 > Claude Haiku 호출(도구 없음) > 문장 정리
 * 같은 지역·측정 시각·언어는 30분 보관, 느리면 빈 안내 즉시 반환 (호출은 계속되어 다음 요청에 보관 값 사용)
 */
@Slf4j
@Service
public class NowGuideService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "now-guide-system.txt";
    private static final String OPERATION_NAME = "write_now_guide";
    private static final long MAXIMUM_OUTPUT_TOKENS = 600;
    // 안내 보관 시간 (측정 갱신 주기보다 길게)
    private static final Duration GUIDE_TIME_TO_LIVE = Duration.ofMinutes(30);
    // 실패·상한 초과 보관 시간 (같은 요청이 모델을 반복 호출하지 않게)
    private static final Duration FAILURE_TIME_TO_LIVE = Duration.ofMinutes(2);
    // 화면이 안내를 기다리는 최대 시간 (넘으면 원문 문구)
    private static final long MAXIMUM_WAIT_SECONDS = 8;

    private final LiveInfoService liveInfoService;
    private final ClaudeClient claudeClient;
    private final LiveInfoCache liveInfoCache;
    private final NowGuideDailyCallLimiter dailyCallLimiter;
    private final AnalysisResultStore analysisResultStore;
    private final String systemPrompt;
    private final ExecutorService executorService = Executors.newVirtualThreadPerTaskExecutor();
    // 같은 키 동시 요청은 모델 호출 1건으로 합침
    private final Map<String, CompletableFuture<NowGuide>> runningByKey = new ConcurrentHashMap<>();

    public NowGuideService(
            LiveInfoService liveInfoService,
            ClaudeClient claudeClient,
            LiveInfoCache liveInfoCache,
            NowGuideDailyCallLimiter dailyCallLimiter,
            AnalysisResultStore analysisResultStore,
            PromptTemplateLoader promptTemplateLoader) {
        this.liveInfoService = liveInfoService;
        this.claudeClient = claudeClient;
        this.liveInfoCache = liveInfoCache;
        this.dailyCallLimiter = dailyCallLimiter;
        this.analysisResultStore = analysisResultStore;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 카드별 안내 (측정값이 없거나 모델이 느리거나 실패하면 빈 안내 > 화면은 원문 유지)
     */
    public NowGuide findGuide(double latitude, double longitude, String requestedLanguage) {
        JsonNode cityNow = liveInfoService.findCityNow(latitude, longitude);
        if (!NowGuideInputBuilder.hasGuideSource(cityNow)) {
            return NowGuide.empty();
        }
        String language = NowGuideInputBuilder.toGuideLanguage(requestedLanguage);
        String cacheKey = NowGuideInputBuilder.buildCacheKey(cityNow, language);
        NowGuide cachedGuide = liveInfoCache.find(cacheKey);
        if (cachedGuide != null) {
            return cachedGuide;
        }
        return waitForGuide(cacheKey, cityNow, language);
    }

    // 실행 중인 호출에 합류 > 최대 대기 후 빈 안내
    private NowGuide waitForGuide(String cacheKey, JsonNode cityNow, String language) {
        CompletableFuture<NowGuide> ownFuture = new CompletableFuture<>();
        CompletableFuture<NowGuide> runningFuture = runningByKey.putIfAbsent(cacheKey, ownFuture);
        CompletableFuture<NowGuide> guideFuture = runningFuture != null ? runningFuture : ownFuture;
        if (runningFuture == null) {
            startGeneration(cacheKey, cityNow, language, ownFuture);
        }
        try {
            return guideFuture.get(MAXIMUM_WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException timeout) {
            log.warn("[now guide] slow : answered without guide after {}s", MAXIMUM_WAIT_SECONDS);
            return NowGuide.empty();
        } catch (InterruptedException interruption) {
            Thread.currentThread().interrupt();
            return NowGuide.empty();
        } catch (ExecutionException failure) {
            return NowGuide.empty();
        }
    }

    // 상한 확인 > 비동기 호출 > 보관 (성공·실패 공통으로 진행 목록에서 제거)
    private void startGeneration(
            String cacheKey, JsonNode cityNow, String language, CompletableFuture<NowGuide> ownFuture) {
        if (!dailyCallLimiter.tryAcquire()) {
            log.warn("[now guide] rejected : daily call limit reached");
            finish(cacheKey, NowGuide.empty(), FAILURE_TIME_TO_LIVE, ownFuture);
            return;
        }
        executorService.execute(() -> {
            NowGuide guide = generateGuide(cityNow, language);
            finish(cacheKey, guide, guide.hasAnyGuide() ? GUIDE_TIME_TO_LIVE : FAILURE_TIME_TO_LIVE, ownFuture);
        });
    }

    private void finish(String cacheKey, NowGuide guide, Duration timeToLive, CompletableFuture<NowGuide> ownFuture) {
        liveInfoCache.put(cacheKey, guide, timeToLive);
        runningByKey.remove(cacheKey);
        ownFuture.complete(guide);
    }

    // Claude 호출 > 정리 (실패는 빈 안내, 호출 기록 저장은 성공·실패 공통)
    private NowGuide generateGuide(JsonNode cityNow, String language) {
        String userMessage = NowGuideInputBuilder.buildUserMessage(cityNow, language);
        CallTrace callTrace = new CallTrace();
        try {
            NowGuide rawGuide = claudeClient.requestStructuredOutput(
                    new LlmRequest<>(
                            LlmTask.NOW_GUIDE, PipelineStep.S7, OPERATION_NAME, systemPrompt, userMessage,
                            NowGuide.class, MAXIMUM_OUTPUT_TOKENS),
                    callTrace);
            return NowGuideOutputCleaner.clean(rawGuide, userMessage);
        } catch (RuntimeException failure) {
            log.warn("[now guide] failed : {}", failure.getClass().getSimpleName());
            return NowGuide.empty();
        } finally {
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }
}
