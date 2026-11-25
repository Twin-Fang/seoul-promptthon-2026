package kr.twinfang.seoulit.llm;

import com.anthropic.client.AnthropicClient;
import com.anthropic.core.JsonValue;
import com.anthropic.errors.AnthropicException;
import com.anthropic.errors.AnthropicInvalidDataException;
import com.anthropic.errors.AnthropicIoException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.errors.BadRequestException;
import com.anthropic.errors.NotFoundException;
import com.anthropic.errors.PermissionDeniedException;
import com.anthropic.errors.RateLimitException;
import com.anthropic.errors.UnauthorizedException;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.StructuredMessage;
import com.anthropic.models.messages.StructuredMessageCreateParams;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.SeoulitProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

/**
 * Claude 호출 한 곳: 구조화 출력 요청, 거절 처리, 재시도 1회, 토큰 수 기록
 * 도구 없음, thinking·temperature 미전송 (이 모델에서 400)
 */
@Slf4j
@Component
public class ClaudeClient {

    // 최초 1회 + 재시도 1회
    private static final int MAXIMUM_ATTEMPT_COUNT = 2;
    // 거절 시 서버 쪽 대체 모델 사용 (요청 본문 속성, 베타 헤더와 한 쌍)
    private static final String FALLBACKS_BODY_PROPERTY = "fallbacks";
    private static final String FALLBACKS_DEFAULT_VALUE = "default";
    private static final String BETA_HEADER_NAME = "anthropic-beta";
    private static final String SERVER_SIDE_FALLBACK_BETA = "server-side-fallback-2026-07-01";
    private static final int STRUCTURED_RESULT_COUNT = 1;

    private final ObjectProvider<AnthropicClient> anthropicClientProvider;
    private final SeoulitProperties seoulitProperties;

    public ClaudeClient(ObjectProvider<AnthropicClient> anthropicClientProvider, SeoulitProperties seoulitProperties) {
        this.anthropicClientProvider = anthropicClientProvider;
        this.seoulitProperties = seoulitProperties;
    }

    /**
     * 구조화 출력 요청: 키 확인 > 호출(실패 시 재시도 1회) > 거절 검사 > 출력 읽기 > 호출 기록
     */
    public <T> T requestStructuredOutput(LlmRequest<T> llmRequest, CallTrace callTrace) {
        AnthropicClient anthropicClient = requireConfiguredClient();
        StructuredMessageCreateParams<T> messageCreateParams = buildMessageCreateParams(llmRequest);
        LlmCallFailure lastFailure = null;
        for (int attemptNumber = 1; attemptNumber <= MAXIMUM_ATTEMPT_COUNT; attemptNumber++) {
            lastFailure = null;
            Stopwatch stopwatch = Stopwatch.start();
            try {
                return callOnce(anthropicClient, messageCreateParams, llmRequest, callTrace, stopwatch);
            } catch (LlmCallFailure failure) {
                lastFailure = failure;
            } catch (BadRequestException | UnauthorizedException | PermissionDeniedException
                    | NotFoundException exception) {
                lastFailure = new LlmCallFailure("request rejected " + exception.statusCode(), false, exception);
            } catch (RateLimitException exception) {
                lastFailure = new LlmCallFailure("rate limited 429", true, exception);
            } catch (AnthropicServiceException exception) {
                lastFailure = new LlmCallFailure("service error " + exception.statusCode(), true, exception);
            } catch (AnthropicIoException exception) {
                lastFailure = new LlmCallFailure("connection error", true, exception);
            } catch (AnthropicInvalidDataException exception) {
                lastFailure = new LlmCallFailure("output does not match schema", true, exception);
            } catch (AnthropicException exception) {
                lastFailure = new LlmCallFailure("sdk error", true, exception);
            }
            recordFailure(llmRequest, callTrace, stopwatch, lastFailure, attemptNumber);
            if (!lastFailure.isRetryable()) {
                break;
            }
        }
        throw new SeoulitException(ErrorCode.LLM_FAILED, ErrorCode.LLM_FAILED.getDefaultMessage(), lastFailure);
    }

    public boolean isConfigured() {
        return seoulitProperties.llm().isConfigured();
    }

    public String findModelName() {
        return seoulitProperties.llm().model();
    }

    private AnthropicClient requireConfiguredClient() {
        AnthropicClient anthropicClient = anthropicClientProvider.getIfAvailable();
        if (anthropicClient == null) {
            throw new SeoulitException(ErrorCode.LLM_NOT_CONFIGURED);
        }
        return anthropicClient;
    }

    // effort low 먼저 지정 > 출력 타입 지정 (SDK가 두 값을 한 output_config로 합침)
    <T> StructuredMessageCreateParams<T> buildMessageCreateParams(LlmRequest<T> llmRequest) {
        return MessageCreateParams.builder()
                .model(seoulitProperties.llm().model())
                .maxTokens(llmRequest.maximumOutputTokens())
                .system(llmRequest.systemPrompt())
                .addUserMessage(llmRequest.userMessage())
                .outputConfig(OutputConfig.builder().effort(OutputConfig.Effort.LOW).build())
                .outputConfig(llmRequest.outputType())
                .putAdditionalBodyProperty(FALLBACKS_BODY_PROPERTY, JsonValue.from(FALLBACKS_DEFAULT_VALUE))
                .putAdditionalHeader(BETA_HEADER_NAME, SERVER_SIDE_FALLBACK_BETA)
                .build();
    }

    private <T> T callOnce(
            AnthropicClient anthropicClient,
            StructuredMessageCreateParams<T> messageCreateParams,
            LlmRequest<T> llmRequest,
            CallTrace callTrace,
            Stopwatch stopwatch) {
        StructuredMessage<T> structuredMessage = anthropicClient.messages().create(messageCreateParams);
        T structuredOutput = readStructuredOutput(structuredMessage);
        long durationMilliseconds = stopwatch.measureElapsedMilliseconds();
        long inputTokens = structuredMessage.usage().inputTokens();
        long outputTokens = structuredMessage.usage().outputTokens();
        callTrace.add(CallRecord.createSucceededWithTokens(
                llmRequest.pipelineStep(), llmRequest.operation(), durationMilliseconds, STRUCTURED_RESULT_COUNT,
                inputTokens, outputTokens));
        log.info("[llm] succeeded : {} {} {}ms tokens in={} out={}",
                llmRequest.pipelineStep(), llmRequest.operation(), durationMilliseconds, inputTokens, outputTokens);
        return structuredOutput;
    }

    // stop_reason 검사 먼저 (refusal: 재시도 안 함, max_tokens: 잘린 JSON이라 재시도)
    private <T> T readStructuredOutput(StructuredMessage<T> structuredMessage) {
        StopReason stopReason = structuredMessage.stopReason().orElse(null);
        if (StopReason.REFUSAL.equals(stopReason)) {
            throw new LlmCallFailure("llm refused", false, null);
        }
        if (StopReason.MAX_TOKENS.equals(stopReason)) {
            throw new LlmCallFailure("output truncated by max_tokens", true, null);
        }
        return structuredMessage.content().stream()
                .flatMap(contentBlock -> contentBlock.text().stream())
                .map(structuredTextBlock -> structuredTextBlock.text())
                .findFirst()
                .orElseThrow(() -> new LlmCallFailure("no text block in response", true, null));
    }

    private void recordFailure(
            LlmRequest<?> llmRequest,
            CallTrace callTrace,
            Stopwatch stopwatch,
            LlmCallFailure failure,
            int attemptNumber) {
        long durationMilliseconds = stopwatch.measureElapsedMilliseconds();
        callTrace.add(CallRecord.createFailed(
                llmRequest.pipelineStep(), CallTarget.LLM, llmRequest.operation(), durationMilliseconds,
                failure.getMessage()));
        log.warn("[llm] failed {} : {} {} attempt={} {}ms ({})",
                ErrorCode.LLM_FAILED.getHttpStatus().value(),
                llmRequest.pipelineStep(),
                llmRequest.operation(),
                attemptNumber,
                durationMilliseconds,
                LogTextSanitizer.sanitize(describeFailure(failure)));
    }

    private String describeFailure(LlmCallFailure failure) {
        Throwable cause = failure.getCause();
        if (cause == null || cause.getMessage() == null) {
            return failure.getMessage();
        }
        return failure.getMessage() + " / " + cause.getMessage();
    }

    /**
     * 호출 1회의 실패 사유와 재시도 가능 여부
     */
    private static final class LlmCallFailure extends RuntimeException {

        private final boolean isRetryable;

        private LlmCallFailure(String reason, boolean isRetryable, Throwable cause) {
            super(reason, cause);
            this.isRetryable = isRetryable;
        }

        private boolean isRetryable() {
            return isRetryable;
        }
    }
}
