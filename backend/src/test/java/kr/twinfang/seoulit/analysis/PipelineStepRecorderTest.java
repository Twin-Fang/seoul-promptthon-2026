package kr.twinfang.seoulit.analysis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import kr.twinfang.seoulit.analysis.PipelineStepEvent.StepStatus;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import org.junit.jupiter.api.Test;

class PipelineStepRecorderTest {

    private final CallTrace callTrace = new CallTrace();
    private final List<PipelineStepEvent> publishedEvents = new ArrayList<>();
    private final PipelineStepRecorder stepRecorder = new PipelineStepRecorder(callTrace, publishedEvents::add);

    @Test
    void publishesStartedThenCompletedWithMeasuredValues() {
        stepRecorder.runStep(
                PipelineStep.S2,
                () -> {
                    callTrace.add(CallRecord.createSucceededWithTokens(PipelineStep.S2, "extract_places", 3200, 1, 1962, 328));
                    return List.of("Gamkkotdang", "Gyeongbokgung");
                },
                List::size,
                placeNames -> String.join(", ", placeNames));

        assertThat(publishedEvents).extracting(PipelineStepEvent::status)
                .containsExactly(StepStatus.STARTED, StepStatus.COMPLETED);
        PipelineStepEvent completedEvent = publishedEvents.get(1);
        assertThat(completedEvent.step()).isEqualTo("S2");
        assertThat(completedEvent.label()).isEqualTo("Extract places (Claude, no tools)");
        assertThat(completedEvent.resultCount()).isEqualTo(2);
        assertThat(completedEvent.detail()).isEqualTo("Gamkkotdang, Gyeongbokgung");
        assertThat(completedEvent.inputTokens()).isEqualTo(1962);
        assertThat(completedEvent.outputTokens()).isEqualTo(328);
    }

    @Test
    void startedEventCarriesOnlyStepStatusAndLabelInJson() throws Exception {
        JsonNode startedJson = new ObjectMapper().valueToTree(PipelineStepEvent.createStarted(PipelineStep.S3));

        assertThat(startedJson.fieldNames()).toIterable().containsExactly("step", "status", "label");
        assertThat(startedJson.path("status").asText()).isEqualTo("STARTED");
    }

    @Test
    void publishesFailedAndRethrowsWhenStepThrows() {
        assertThatThrownBy(() -> stepRecorder.runStep(
                PipelineStep.S2,
                () -> {
                    throw new SeoulitException(ErrorCode.LLM_FAILED);
                },
                result -> 0,
                result -> "unused")).isInstanceOf(SeoulitException.class);

        assertThat(publishedEvents).extracting(PipelineStepEvent::status)
                .containsExactly(StepStatus.STARTED, StepStatus.FAILED);
    }

    @Test
    void marksDegradedStepAsFailedAndDescribesFallbackInDetail() {
        stepRecorder.runStep(
                PipelineStep.S4,
                () -> {
                    stepRecorder.markStepDegraded(PipelineStep.S4, "time budget exceeded");
                    callTrace.add(CallRecord.createFallback(
                            PipelineStep.S4, FallbackKind.RULE_BASED_JUDGE, "time budget exceeded"));
                    return 1;
                },
                matchedCount -> matchedCount,
                matchedCount -> matchedCount + " of 2 matched");

        PipelineStepSummary stepSummary = stepRecorder.buildSummaries().get(3);
        assertThat(stepSummary.isSuccess()).isFalse();
        assertThat(stepSummary.callCount()).isZero();
        assertThat(stepSummary.detail()).isEqualTo(
                "1 of 2 matched; degraded: time budget exceeded; fallback: rule-based fallback (time budget exceeded)");
        assertThat(publishedEvents.get(1).status()).isEqualTo(StepStatus.FAILED);
    }

    @Test
    void mapsExceptionsToStreamErrorEvents() {
        assertThat(AnalysisStreamService.toErrorResponse(new SeoulitException(ErrorCode.LLM_FAILED, "model down")))
                .satisfies(errorResponse -> {
                    assertThat(errorResponse.code()).isEqualTo("LLM_FAILED");
                    assertThat(errorResponse.message()).isEqualTo("model down");
                });
        assertThat(AnalysisStreamService.toErrorResponse(new IllegalStateException("secret detail")).message())
                .isEqualTo(ErrorCode.INTERNAL_ERROR.getDefaultMessage());
    }
}
