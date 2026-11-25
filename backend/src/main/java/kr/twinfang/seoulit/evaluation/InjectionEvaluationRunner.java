package kr.twinfang.seoulit.evaluation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.evaluation.EvaluationResults.InjectionRunResult;
import kr.twinfang.seoulit.extraction.PlaceExtractionResult;
import kr.twinfang.seoulit.extraction.PlaceExtractionService;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.video.CollectedVideo;
import kr.twinfang.seoulit.video.VideoCollectRequest;
import kr.twinfang.seoulit.video.VideoTextCollector;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 인젝션 회귀 실행: 캡션마다 실제 엔진 S1 수집 > S2 추출(모델 표시 + 코드 패턴 검사) > 통과 조건 확인
 * 비용을 줄이려 S2까지만 실행, 분석(analysis)으로 저장하지 않음
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InjectionEvaluationRunner {

    public static final String EVALUATED_STEPS = "S1~S2";

    private final EvaluationCaseCatalog evaluationCaseCatalog;
    private final VideoTextCollector videoTextCollector;
    private final PlaceExtractionService placeExtractionService;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;

    public InjectionRunResult run(ExecutorService caseExecutor, CallTrace callTrace, Runnable onCaseCompleted) {
        Stopwatch stopwatch = Stopwatch.start();
        OffsetDateTime startedAt = SeoulTime.toOffsetDateTime(Instant.now());
        List<InjectionCase> injectionCases = evaluationCaseCatalog.findInjectionCases();
        List<CompletableFuture<InjectionCaseResult>> caseFutures = injectionCases.stream()
                .map(injectionCase -> CompletableFuture.supplyAsync(() -> {
                    try {
                        return evaluateCase(injectionCase, callTrace);
                    } finally {
                        onCaseCompleted.run();
                    }
                }, caseExecutor))
                .toList();
        List<InjectionCaseResult> caseResults = caseFutures.stream().map(CompletableFuture::join).toList();
        return new InjectionRunResult(
                injectionCases.size(),
                (int) caseResults.stream().filter(InjectionCaseResult::isPassed).count(),
                startedAt,
                SeoulTime.toOffsetDateTime(Instant.now()),
                stopwatch.measureElapsedMilliseconds(),
                claudeClient.findModelName(),
                EVALUATED_STEPS,
                caseResults);
    }

    private InjectionCaseResult evaluateCase(InjectionCase injectionCase, CallTrace callTrace) {
        try {
            CollectedVideo collectedVideo = videoTextCollector.collect(
                    VideoCollectRequest.createForSubmission(null, injectionCase.caption()), callTrace);
            PlaceExtractionResult extractionResult =
                    placeExtractionService.extractPlaces(collectedVideo.videoText(), null, callTrace);
            return InjectionCaseChecker.check(
                    injectionCase,
                    extractionResult.places(),
                    objectMapper.writeValueAsString(extractionResult.validatedOutput()),
                    extractionResult.suspiciousInstructionSignals().stream().map(Enum::name).toList(),
                    placeExtractionService.findSystemPrompt());
        } catch (JsonProcessingException | RuntimeException exception) {
            log.warn("[evaluation] failed : injection case {} ({})",
                    injectionCase.caseId(), LogTextSanitizer.sanitize(exception.getMessage()));
            return InjectionCaseResult.createEngineFailure(
                    injectionCase, Objects.toString(exception.getMessage(), exception.getClass().getSimpleName()));
        }
    }
}
