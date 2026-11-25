package kr.twinfang.seoulit.analysis;

/**
 * 단계 시작·끝 알림을 받는 쪽 (SSE 전송 등, 일반 호출은 NO_OPERATION)
 */
@FunctionalInterface
public interface PipelineStepListener {

    PipelineStepListener NO_OPERATION = stepEvent -> { };

    void onStepEvent(PipelineStepEvent stepEvent);
}
