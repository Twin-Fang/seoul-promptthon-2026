package kr.twinfang.seoulit.analysis;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.function.ToIntFunction;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.Stopwatch;

/**
 * 단계별 실행 기록: 시작·끝 알림 발행 > 실행 시간·결과 건수·요약 측정 > 호출 기록과 합쳐 처리 과정 표(S1~S6) 생성
 */
public class PipelineStepRecorder {

    // 여행자 화면에 보이는 단계 (S7은 리포트 단계라 제외)
    private static final List<PipelineStep> ANALYSIS_STEPS = List.of(
            PipelineStep.S1, PipelineStep.S2, PipelineStep.S3, PipelineStep.S4, PipelineStep.S5, PipelineStep.S6);
    private static final String DETAIL_FAILED = "failed";
    private static final String DETAIL_PART_DELIMITER = "; ";

    private final CallTrace callTrace;
    private final PipelineStepListener stepListener;
    private final Map<PipelineStep, StepOutcome> outcomeByStep = new EnumMap<>(PipelineStep.class);
    // 시간 한도 초과 등으로 축소 실행된 단계 > 사유
    private final Map<PipelineStep, String> degradedReasonByStep = new ConcurrentHashMap<>();

    public PipelineStepRecorder(CallTrace callTrace) {
        this(callTrace, PipelineStepListener.NO_OPERATION);
    }

    public PipelineStepRecorder(CallTrace callTrace, PipelineStepListener stepListener) {
        this.callTrace = callTrace;
        this.stepListener = stepListener;
    }

    /**
     * 단계 1개 실행: 시작 알림 > 실행 > 끝 알림 (예외 시에도 소요 시간 기록·FAILED 알림 후 다시 던짐)
     */
    public <T> T runStep(
            PipelineStep pipelineStep, Supplier<T> stepAction, ToIntFunction<T> resultCounter,
            Function<T, String> detailDescriber) {
        return runStep(pipelineStep, stepAction, resultCounter, detailDescriber, stepResult -> Map.of());
    }

    /**
     * 단계 1개 실행 + 화면용 값(factsDescriber: PipelineStepFacts의 키 > 값)
     */
    public <T> T runStep(
            PipelineStep pipelineStep, Supplier<T> stepAction, ToIntFunction<T> resultCounter,
            Function<T, String> detailDescriber, Function<T, Map<String, Object>> factsDescriber) {
        Stopwatch stopwatch = Stopwatch.start();
        stepListener.onStepEvent(PipelineStepEvent.createStarted(pipelineStep));
        try {
            T stepResult = stepAction.get();
            outcomeByStep.put(pipelineStep, new StepOutcome(
                    stopwatch.measureElapsedMilliseconds(), resultCounter.applyAsInt(stepResult), true,
                    detailDescriber.apply(stepResult), factsDescriber.apply(stepResult)));
            return stepResult;
        } catch (RuntimeException exception) {
            outcomeByStep.put(pipelineStep,
                    new StepOutcome(stopwatch.measureElapsedMilliseconds(), 0, false, DETAIL_FAILED, Map.of()));
            throw exception;
        } finally {
            // 끝 알림 (성공·실패 공통)
            stepListener.onStepEvent(PipelineStepEvent.createFinished(buildSummary(pipelineStep)));
        }
    }

    /**
     * 단계를 축소 실행으로 표시 (요청은 계속 진행, 그 단계는 FAILED로 표기)
     */
    public void markStepDegraded(PipelineStep pipelineStep, String reason) {
        degradedReasonByStep.put(pipelineStep, reason);
    }

    /**
     * 처리 과정 표: S1~S6 각 1행 (실행하지 않은 단계는 0으로 채움)
     */
    public List<PipelineStepSummary> buildSummaries() {
        return ANALYSIS_STEPS.stream().map(this::buildSummary).toList();
    }

    private PipelineStepSummary buildSummary(PipelineStep pipelineStep) {
        StepOutcome stepOutcome = outcomeByStep.getOrDefault(pipelineStep, new StepOutcome(0, 0, true, null, Map.of()));
        List<CallRecord> stepCalls = callTrace.findByStep(pipelineStep);
        boolean hasOnlyFailedCalls = !stepCalls.isEmpty() && stepCalls.stream().noneMatch(CallRecord::isSuccess);
        boolean isDegraded = degradedReasonByStep.containsKey(pipelineStep);
        return new PipelineStepSummary(
                pipelineStep.name(),
                pipelineStep.getLabel(),
                stepOutcome.durationMilliseconds(),
                stepCalls.size(),
                stepOutcome.resultCount(),
                sumTokens(stepCalls, CallRecord::inputTokens),
                sumTokens(stepCalls, CallRecord::outputTokens),
                stepOutcome.isCompleted() && !hasOnlyFailedCalls && !isDegraded,
                buildDetail(pipelineStep, stepOutcome.detail()),
                buildDetailFacts(pipelineStep, stepOutcome.detailFacts()));
    }

    // 단계가 낸 값 + 실행된 대체 동작 종류 + 시간 한도 축소 여부 (없으면 null)
    private Map<String, Object> buildDetailFacts(PipelineStep pipelineStep, Map<String, Object> outcomeFacts) {
        Map<String, Object> detailFacts = new LinkedHashMap<>(outcomeFacts);
        List<String> fallbackKindNames = callTrace.findFallbacksByStep(pipelineStep).stream()
                .map(PipelineStepRecorder::toFallbackKindName)
                .distinct()
                .toList();
        if (!fallbackKindNames.isEmpty()) {
            detailFacts.put(PipelineStepFacts.FALLBACKS, fallbackKindNames);
        }
        if (degradedReasonByStep.containsKey(pipelineStep)) {
            detailFacts.put(PipelineStepFacts.IS_TIME_LIMITED, true);
        }
        return detailFacts.isEmpty() ? null : detailFacts;
    }

    // 대체 동작 기록 > FallbackKind 이름 (모르는 값은 operation 그대로)
    private static String toFallbackKindName(CallRecord fallbackRecord) {
        return Arrays.stream(FallbackKind.values())
                .filter(fallbackKind -> fallbackKind.getOperationName().equals(fallbackRecord.operation()))
                .map(FallbackKind::name)
                .findFirst()
                .orElse(fallbackRecord.operation());
    }

    // 결과 요약 + 축소 사유 + 대체 동작 표기 (없으면 null)
    private String buildDetail(PipelineStep pipelineStep, String outcomeDetail) {
        String degradedReason = degradedReasonByStep.get(pipelineStep);
        String fallbackNotes = callTrace.findFallbacksByStep(pipelineStep).stream()
                .map(PipelineStepRecorder::describeFallback)
                .distinct()
                .collect(Collectors.joining(", "));
        String detail = Stream.of(
                        outcomeDetail,
                        degradedReason == null ? null : "degraded: " + degradedReason,
                        fallbackNotes.isEmpty() ? null : "fallback: " + fallbackNotes)
                .filter(Objects::nonNull)
                .filter(detailPart -> !detailPart.isBlank())
                .collect(Collectors.joining(DETAIL_PART_DELIMITER));
        return detail.isEmpty() ? null : detail;
    }

    // 대체 동작 1건 > "rule-based fallback (llm judge failed)"
    private static String describeFallback(CallRecord fallbackRecord) {
        String detailLabel = Arrays.stream(FallbackKind.values())
                .filter(fallbackKind -> fallbackKind.getOperationName().equals(fallbackRecord.operation()))
                .map(FallbackKind::getDetailLabel)
                .findFirst()
                .orElse(fallbackRecord.operation());
        return fallbackRecord.errorMessage() == null
                ? detailLabel
                : detailLabel + " (" + fallbackRecord.errorMessage() + ")";
    }

    // 토큰 값이 하나도 없으면(LLM 단계가 아니면) null
    private Integer sumTokens(List<CallRecord> stepCalls, Function<CallRecord, Integer> tokenReader) {
        List<Integer> tokenCounts = stepCalls.stream().map(tokenReader).filter(Objects::nonNull).toList();
        return tokenCounts.isEmpty() ? null : tokenCounts.stream().mapToInt(Integer::intValue).sum();
    }

    private record StepOutcome(
            long durationMilliseconds, int resultCount, boolean isCompleted, String detail,
            Map<String, Object> detailFacts) {
    }
}
