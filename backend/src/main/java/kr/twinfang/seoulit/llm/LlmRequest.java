package kr.twinfang.seoulit.llm;

import kr.twinfang.seoulit.calllog.PipelineStep;

/**
 * Claude 구조화 출력 요청 1건: 단계, 시스템 프롬프트, 사용자 메시지, 출력 타입, 토큰 한도
 */
public record LlmRequest<T>(
        PipelineStep pipelineStep,
        String operation,
        String systemPrompt,
        String userMessage,
        Class<T> outputType,
        long maximumOutputTokens) {
}
