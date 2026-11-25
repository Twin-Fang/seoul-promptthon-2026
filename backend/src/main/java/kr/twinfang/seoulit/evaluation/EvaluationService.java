package kr.twinfang.seoulit.evaluation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Function;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.evaluation.EvaluationResults.AccuracyRunResult;
import kr.twinfang.seoulit.evaluation.EvaluationResults.EvaluationResponse;
import kr.twinfang.seoulit.evaluation.EvaluationResults.InjectionRunResult;
import kr.twinfang.seoulit.llm.ClaudeClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * 평가 실행 관리: 백그라운드 시작(한 번에 하나만) > 진행 수 집계 > 결과 저장, 종류별 마지막 결과 조회
 * 실제 Claude·재단 MCP를 부르므로 비용 발생 (정확도 약 40회, 인젝션 10회). 호출 기록은 분석 없이(analysisId = null) 저장
 */
@Slf4j
@Service
public class EvaluationService {

    private final AccuracyEvaluationRunner accuracyEvaluationRunner;
    private final InjectionEvaluationRunner injectionEvaluationRunner;
    private final EvaluationCaseCatalog evaluationCaseCatalog;
    private final EvaluationRunRepository evaluationRunRepository;
    private final CallLogRecorder callLogRecorder;
    private final ClaudeClient claudeClient;
    private final ObjectMapper objectMapper;
    private final ExecutorService evaluationExecutor;
    // 도는 중인 평가 (없으면 null)
    private final AtomicReference<EvaluationKind> runningKind = new AtomicReference<>();
    private final AtomicInteger completedCaseCount = new AtomicInteger();
    private final AtomicInteger totalCaseCount = new AtomicInteger();
    private final AtomicReference<String> lastErrorMessage = new AtomicReference<>();

    public EvaluationService(
            AccuracyEvaluationRunner accuracyEvaluationRunner,
            InjectionEvaluationRunner injectionEvaluationRunner,
            EvaluationCaseCatalog evaluationCaseCatalog,
            EvaluationRunRepository evaluationRunRepository,
            CallLogRecorder callLogRecorder,
            ClaudeClient claudeClient,
            ObjectMapper objectMapper,
            @Qualifier(ExecutorConfig.EVALUATION_EXECUTOR) ExecutorService evaluationExecutor) {
        this.accuracyEvaluationRunner = accuracyEvaluationRunner;
        this.injectionEvaluationRunner = injectionEvaluationRunner;
        this.evaluationCaseCatalog = evaluationCaseCatalog;
        this.evaluationRunRepository = evaluationRunRepository;
        this.callLogRecorder = callLogRecorder;
        this.claudeClient = claudeClient;
        this.objectMapper = objectMapper;
        this.evaluationExecutor = evaluationExecutor;
    }

    /**
     * 정확도 평가 시작 (다른 평가가 도는 중이면 false, 키가 없으면 LLM_NOT_CONFIGURED)
     */
    public boolean startAccuracyRun() {
        return startRun(
                EvaluationKind.ACCURACY,
                evaluationCaseCatalog.findLabelledVideoCases().size(),
                callTrace -> accuracyEvaluationRunner.run(
                        evaluationExecutor, callTrace, completedCaseCount::incrementAndGet));
    }

    public boolean startInjectionRun() {
        return startRun(
                EvaluationKind.INJECTION,
                evaluationCaseCatalog.findInjectionCases().size(),
                callTrace -> injectionEvaluationRunner.run(
                        evaluationExecutor, callTrace, completedCaseCount::incrementAndGet));
    }

    public EvaluationResponse findEvaluation() {
        EvaluationKind currentRunningKind = runningKind.get();
        return new EvaluationResponse(
                currentRunningKind != null,
                currentRunningKind == null ? null : currentRunningKind.name(),
                completedCaseCount.get(),
                totalCaseCount.get(),
                lastErrorMessage.get(),
                findLatestResult(EvaluationKind.ACCURACY, AccuracyRunResult.class),
                findLatestResult(EvaluationKind.INJECTION, InjectionRunResult.class));
    }

    private boolean startRun(EvaluationKind kind, int caseCount, Function<CallTrace, Object> evaluationRun) {
        if (!claudeClient.isConfigured()) {
            throw new SeoulitException(ErrorCode.LLM_NOT_CONFIGURED);
        }
        if (!runningKind.compareAndSet(null, kind)) {
            return false;
        }
        completedCaseCount.set(0);
        totalCaseCount.set(caseCount);
        lastErrorMessage.set(null);
        CompletableFuture.runAsync(() -> runAndStore(kind, evaluationRun), evaluationExecutor);
        return true;
    }

    // 실행 > 결과 저장 > 호출 기록 저장 (성공·실패 공통: 진행 상태 해제)
    private void runAndStore(EvaluationKind kind, Function<CallTrace, Object> evaluationRun) {
        CallTrace callTrace = new CallTrace();
        try {
            Object runResult = evaluationRun.apply(callTrace);
            evaluationRunRepository.save(EvaluationRun.create(kind, objectMapper.writeValueAsString(runResult)));
            log.info("[evaluation] finished : kind={} cases={}", kind, totalCaseCount.get());
        } catch (JsonProcessingException | RuntimeException exception) {
            lastErrorMessage.set(Objects.toString(exception.getMessage(), exception.getClass().getSimpleName()));
            log.error("[evaluation] failed 500 : kind={} ({})",
                    kind, LogTextSanitizer.sanitize(exception.getMessage()), exception);
        } finally {
            saveCallsQuietly(callTrace);
            runningKind.set(null);
        }
    }

    private void saveCallsQuietly(CallTrace callTrace) {
        try {
            callLogRecorder.saveTrace(callTrace, null);
        } catch (RuntimeException exception) {
            log.warn("[evaluation] failed : call log not saved ({})", LogTextSanitizer.sanitize(exception.getMessage()));
        }
    }

    // 저장 형식이 바뀌어 읽지 못하면 결과 없음으로 처리
    private <T> T findLatestResult(EvaluationKind kind, Class<T> resultType) {
        return evaluationRunRepository.findFirstByKindOrderByIdDesc(kind)
                .map(evaluationRun -> {
                    try {
                        // 저장된 시각의 +09:00 표기 유지
                        return objectMapper.readerFor(resultType)
                                .without(DeserializationFeature.ADJUST_DATES_TO_CONTEXT_TIME_ZONE)
                                .<T>readValue(evaluationRun.getResultJson());
                    } catch (JsonProcessingException exception) {
                        log.warn("[evaluation] failed : stored result not readable id={}", evaluationRun.getId());
                        return null;
                    }
                })
                .orElse(null);
    }
}
