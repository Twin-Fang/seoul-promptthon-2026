package kr.twinfang.seoulit.analysis;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;
import kr.twinfang.seoulit.calllog.PipelineStep;

/**
 * 실시간 단계 이벤트 1건 (DEV-SPEC 11.4, SSE `event: step`의 data)
 * STARTED에는 step·status·label만, COMPLETED·FAILED에는 측정값과 요약(detail 영어, detailFacts 언어 중립 값)까지 (없는 값은 생략)
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PipelineStepEvent(
        String step,
        StepStatus status,
        String label,
        Long durationMilliseconds,
        Integer resultCount,
        String detail,
        Integer inputTokens,
        Integer outputTokens,
        Map<String, Object> detailFacts) {

    public enum StepStatus {
        STARTED,
        COMPLETED,
        FAILED
    }

    public static PipelineStepEvent createStarted(PipelineStep pipelineStep) {
        return new PipelineStepEvent(
                pipelineStep.name(), StepStatus.STARTED, pipelineStep.getLabel(), null, null, null, null, null, null);
    }

    /**
     * 처리 과정 1행 > 끝난 단계 이벤트 (isSuccess가 false면 FAILED)
     */
    public static PipelineStepEvent createFinished(PipelineStepSummary stepSummary) {
        return new PipelineStepEvent(
                stepSummary.step(),
                stepSummary.isSuccess() ? StepStatus.COMPLETED : StepStatus.FAILED,
                stepSummary.label(),
                stepSummary.durationMilliseconds(),
                stepSummary.resultCount(),
                stepSummary.detail(),
                stepSummary.inputTokens(),
                stepSummary.outputTokens(),
                stepSummary.detailFacts());
    }
}
