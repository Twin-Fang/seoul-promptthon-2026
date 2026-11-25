package kr.twinfang.seoulit.analysis;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.function.ToIntFunction;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.Stopwatch;

/**
 * 단계별 실행 기록: 단계 실행 시간·결과 건수 측정 > 호출 기록과 합쳐 처리 과정 표(S1~S6) 생성
 */
public class PipelineStepRecorder {

    // 여행자 화면에 보이는 단계 (S7은 리포트 단계라 제외)
    private static final List<PipelineStep> ANALYSIS_STEPS = List.of(
            PipelineStep.S1, PipelineStep.S2, PipelineStep.S3, PipelineStep.S4, PipelineStep.S5, PipelineStep.S6);

    private final CallTrace callTrace;
    private final Map<PipelineStep, StepOutcome> outcomeByStep = new EnumMap<>(PipelineStep.class);

    public PipelineStepRecorder(CallTrace callTrace) {
        this.callTrace = callTrace;
    }

    /**
     * 단계 1개 실행 (예외 시에도 소요 시간 기록 후 다시 던짐)
     */
    public <T> T runStep(PipelineStep pipelineStep, Supplier<T> stepAction, ToIntFunction<T> resultCounter) {
        Stopwatch stopwatch = Stopwatch.start();
        try {
            T stepResult = stepAction.get();
            outcomeByStep.put(pipelineStep,
                    new StepOutcome(stopwatch.measureElapsedMilliseconds(), resultCounter.applyAsInt(stepResult), true));
            return stepResult;
        } catch (RuntimeException exception) {
            outcomeByStep.put(pipelineStep, new StepOutcome(stopwatch.measureElapsedMilliseconds(), 0, false));
            throw exception;
        }
    }

    /**
     * 처리 과정 표: S1~S6 각 1행 (실행하지 않은 단계는 0으로 채움)
     */
    public List<PipelineStepSummary> buildSummaries() {
        return ANALYSIS_STEPS.stream().map(this::buildSummary).toList();
    }

    private PipelineStepSummary buildSummary(PipelineStep pipelineStep) {
        StepOutcome stepOutcome = outcomeByStep.getOrDefault(pipelineStep, new StepOutcome(0, 0, true));
        List<CallRecord> stepCalls = callTrace.findByStep(pipelineStep);
        boolean hasOnlyFailedCalls = !stepCalls.isEmpty() && stepCalls.stream().noneMatch(CallRecord::isSuccess);
        return new PipelineStepSummary(
                pipelineStep.name(),
                pipelineStep.getLabel(),
                stepOutcome.durationMilliseconds(),
                stepCalls.size(),
                stepOutcome.resultCount(),
                sumTokens(stepCalls, CallRecord::inputTokens),
                sumTokens(stepCalls, CallRecord::outputTokens),
                stepOutcome.isCompleted() && !hasOnlyFailedCalls);
    }

    // 토큰 값이 하나도 없으면(LLM 단계가 아니면) null
    private Integer sumTokens(List<CallRecord> stepCalls, Function<CallRecord, Integer> tokenReader) {
        List<Integer> tokenCounts = stepCalls.stream().map(tokenReader).filter(Objects::nonNull).toList();
        return tokenCounts.isEmpty() ? null : tokenCounts.stream().mapToInt(Integer::intValue).sum();
    }

    private record StepOutcome(long durationMilliseconds, int resultCount, boolean isCompleted) {
    }
}
