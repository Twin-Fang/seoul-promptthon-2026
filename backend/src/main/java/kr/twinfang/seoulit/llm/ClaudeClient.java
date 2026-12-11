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
import com.anthropic.models.messages.Base64ImageSource;
import com.anthropic.models.messages.CacheControlEphemeral;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.ImageBlockParam;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.StructuredMessage;
import com.anthropic.models.messages.StructuredMessageCreateParams;
import com.anthropic.models.messages.TextBlockParam;
import java.util.List;
import java.util.function.Function;
import kr.twinfang.seoulit.calllog.FallbackKind;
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
 * Claude 호출 한 곳: 구조화 출력 요청, 거절 처리, 재시도 1회, 2차 모델 1회, 토큰 수 기록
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

    // 2차 모델은 1회만 시도
    private static final int FALLBACK_MODEL_ATTEMPT_COUNT = 1;

    private final ObjectProvider<AnthropicClient> anthropicClientProvider;
    private final SeoulitProperties seoulitProperties;
    private final LlmTaskSettings taskSettings;

    public ClaudeClient(
            ObjectProvider<AnthropicClient> anthropicClientProvider,
            SeoulitProperties seoulitProperties,
            LlmTaskSettings taskSettings) {
        this.anthropicClientProvider = anthropicClientProvider;
        this.seoulitProperties = seoulitProperties;
        this.taskSettings = taskSettings;
    }

    /**
     * 구조화 출력 요청: 키 확인 > 1차 모델(실패 시 재시도 1회) > 2차 모델 1회 > 모두 실패하면 LLM_FAILED
     */
    public <T> T requestStructuredOutput(LlmRequest<T> llmRequest, CallTrace callTrace) {
        AnthropicClient anthropicClient = requireConfiguredClient();
        String primaryModel = taskSettings.findModel(llmRequest.task());
        String fallbackModel = taskSettings.findFallbackModel(llmRequest.task());
        return callWithModelFallback(
                primaryModel,
                fallbackModel,
                model -> requestWithModel(anthropicClient, llmRequest, callTrace, model, primaryModel),
                () -> {
                    callTrace.add(CallRecord.createFallback(
                            llmRequest.pipelineStep(), FallbackKind.SECONDARY_MODEL, "answered by " + fallbackModel));
                    log.warn("[fallback] secondary model used : {} {} model={}",
                            llmRequest.pipelineStep(), llmRequest.operation(), LogTextSanitizer.sanitize(fallbackModel));
                });
    }

    /**
     * 모델 대체 순서: 1차 모델 > 실패하면 2차 모델 1회 (2차 모델이 없거나 같으면 생략), 2차가 답하면 알림 실행
     */
    <T> T callWithModelFallback(
            String primaryModel, String fallbackModel, Function<String, T> modelCall, Runnable onFallbackAnswered) {
        try {
            return modelCall.apply(primaryModel);
        } catch (SeoulitException primaryFailure) {
            boolean hasDistinctFallbackModel =
                    fallbackModel != null && !fallbackModel.isBlank() && !fallbackModel.equals(primaryModel);
            if (primaryFailure.getErrorCode() != ErrorCode.LLM_FAILED || !hasDistinctFallbackModel) {
                throw primaryFailure;
            }
            T fallbackOutput = modelCall.apply(fallbackModel);
            onFallbackAnswered.run();
            return fallbackOutput;
        }
    }

    // 모델 1개로 호출 (1차 모델: 재시도 1회, 2차 모델: 1회만)
    private <T> T requestWithModel(
            AnthropicClient anthropicClient, LlmRequest<T> llmRequest, CallTrace callTrace, String model,
            String primaryModel) {
        boolean isPrimaryModel = model.equals(primaryModel);
        int maximumAttemptCount = isPrimaryModel ? MAXIMUM_ATTEMPT_COUNT : FALLBACK_MODEL_ATTEMPT_COUNT;
        // 2차 모델이 답한 호출은 operation에 모델명 표기
        String operation = isPrimaryModel ? llmRequest.operation() : llmRequest.operation() + " (" + model + ")";
        StructuredMessageCreateParams<T> messageCreateParams = buildMessageCreateParams(llmRequest, model);
        LlmCallFailure lastFailure = null;
        for (int attemptNumber = 1; attemptNumber <= maximumAttemptCount; attemptNumber++) {
            lastFailure = null;
            Stopwatch stopwatch = Stopwatch.start();
            try {
                return callOnce(anthropicClient, messageCreateParams, llmRequest, operation, callTrace, stopwatch);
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
            recordFailure(llmRequest, operation, callTrace, stopwatch, lastFailure, attemptNumber);
            if (!lastFailure.isRetryable()) {
                break;
            }
        }
        throw new SeoulitException(ErrorCode.LLM_FAILED, ErrorCode.LLM_FAILED.getDefaultMessage(), lastFailure);
    }

    public boolean isConfigured() {
        return seoulitProperties.llm().isConfigured();
    }

    // 평가 기록에 남기는 모델명 (장소 추출 단계)
    public String findModelName() {
        return taskSettings.findModel(LlmTask.EXTRACTION);
    }

    private AnthropicClient requireConfiguredClient() {
        AnthropicClient anthropicClient = anthropicClientProvider.getIfAvailable();
        if (anthropicClient == null) {
            throw new SeoulitException(ErrorCode.LLM_NOT_CONFIGURED);
        }
        return anthropicClient;
    }

    <T> StructuredMessageCreateParams<T> buildMessageCreateParams(LlmRequest<T> llmRequest) {
        return buildMessageCreateParams(llmRequest, taskSettings.findModel(llmRequest.task()));
    }

    // effort 먼저 지정 > 출력 타입 지정 (SDK가 두 값을 한 output_config로 합침)
    <T> StructuredMessageCreateParams<T> buildMessageCreateParams(LlmRequest<T> llmRequest, String model) {
        MessageCreateParams.Builder messageBuilder = MessageCreateParams.builder()
                .model(model)
                .maxTokens(llmRequest.maximumOutputTokens());
        if (llmRequest.task().isSystemPromptCached()) {
            // 캐시 범위: 출력 스키마 + 시스템 프롬프트 (이미지·들린 말은 뒤에 와서 제외)
            messageBuilder.systemOfTextBlockParams(List.of(TextBlockParam.builder()
                    .text(llmRequest.systemPrompt())
                    .cacheControl(CacheControlEphemeral.builder().build())
                    .build()));
        } else {
            messageBuilder.system(llmRequest.systemPrompt());
        }
        if (llmRequest.hasImage()) {
            // 이미지 먼저, 글 나중 (이미지도 데이터일 뿐 지시가 아님: 시스템 프롬프트에 명시)
            messageBuilder.addUserMessageOfContentBlockParams(List.of(
                    ContentBlockParam.ofImage(toImageBlock(llmRequest.image())),
                    ContentBlockParam.ofText(llmRequest.userMessage())));
        } else {
            messageBuilder.addUserMessage(llmRequest.userMessage());
        }
        StructuredMessageCreateParams.Builder<T> structuredBuilder = messageBuilder
                .outputConfig(OutputConfig.builder().effort(findEffort(llmRequest.task(), model)).build())
                .outputConfig(llmRequest.outputType());
        // Haiku는 서버 쪽 거절 대체 미지원
        if (!model.equals(LlmModelIds.HAIKU)) {
            structuredBuilder
                    .putAdditionalBodyProperty(FALLBACKS_BODY_PROPERTY, JsonValue.from(FALLBACKS_DEFAULT_VALUE))
                    .putAdditionalHeader(BETA_HEADER_NAME, SERVER_SIDE_FALLBACK_BETA);
        }
        return structuredBuilder.build();
    }

    // Sonnet(2차 모델 포함)은 low 상한
    private OutputConfig.Effort findEffort(LlmTask task, String model) {
        return model.equals(LlmModelIds.HAIKU) ? task.getHaikuEffort() : OutputConfig.Effort.LOW;
    }

    private ImageBlockParam toImageBlock(LlmImage image) {
        if (image.isUrlSource()) {
            return ImageBlockParam.builder().urlSource(image.url()).build();
        }
        return ImageBlockParam.builder()
                .source(Base64ImageSource.builder()
                        .data(image.base64Data())
                        .mediaType(Base64ImageSource.MediaType.of(image.mediaType()))
                        .build())
                .build();
    }

    private <T> T callOnce(
            AnthropicClient anthropicClient,
            StructuredMessageCreateParams<T> messageCreateParams,
            LlmRequest<T> llmRequest,
            String operation,
            CallTrace callTrace,
            Stopwatch stopwatch) {
        StructuredMessage<T> structuredMessage = anthropicClient.messages().create(messageCreateParams);
        T structuredOutput = readStructuredOutput(structuredMessage);
        long durationMilliseconds = stopwatch.measureElapsedMilliseconds();
        // 입력 토큰은 캐시 읽기·쓰기를 합친 전체 값
        long cacheReadTokens = structuredMessage.usage().cacheReadInputTokens().orElse(0L);
        long inputTokens = structuredMessage.usage().inputTokens() + cacheReadTokens
                + structuredMessage.usage().cacheCreationInputTokens().orElse(0L);
        long outputTokens = structuredMessage.usage().outputTokens();
        callTrace.add(CallRecord.createSucceededWithTokens(
                llmRequest.pipelineStep(), operation, durationMilliseconds, STRUCTURED_RESULT_COUNT,
                inputTokens, outputTokens));
        log.info("[llm] succeeded : {} {} {}ms tokens in={} out={} cache_read={}",
                llmRequest.pipelineStep(), LogTextSanitizer.sanitize(operation), durationMilliseconds, inputTokens,
                outputTokens, cacheReadTokens);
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
            String operation,
            CallTrace callTrace,
            Stopwatch stopwatch,
            LlmCallFailure failure,
            int attemptNumber) {
        long durationMilliseconds = stopwatch.measureElapsedMilliseconds();
        callTrace.add(CallRecord.createFailed(
                llmRequest.pipelineStep(), CallTarget.LLM, operation, durationMilliseconds, failure.getMessage()));
        log.warn("[llm] failed {} : {} {} attempt={} {}ms ({})",
                ErrorCode.LLM_FAILED.getHttpStatus().value(),
                llmRequest.pipelineStep(),
                LogTextSanitizer.sanitize(operation),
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
