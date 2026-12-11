package kr.twinfang.seoulit.llm;

import kr.twinfang.seoulit.calllog.PipelineStep;

/**
 * Claude 구조화 출력 요청 1건: 호출 종류, 단계, 시스템 프롬프트, 사용자 메시지, 출력 타입, 토큰 한도, 이미지(없으면 null)
 */
public record LlmRequest<T>(
        LlmTask task,
        PipelineStep pipelineStep,
        String operation,
        String systemPrompt,
        String userMessage,
        Class<T> outputType,
        long maximumOutputTokens,
        LlmImage image) {

    public LlmRequest(
            LlmTask task, PipelineStep pipelineStep, String operation, String systemPrompt, String userMessage,
            Class<T> outputType, long maximumOutputTokens) {
        this(task, pipelineStep, operation, systemPrompt, userMessage, outputType, maximumOutputTokens, null);
    }

    public boolean hasImage() {
        return image != null;
    }
}
