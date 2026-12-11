package kr.twinfang.seoulit.llm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlaceList;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class ClaudeClientRequestTest {

    private final ClaudeClient claudeClient = new ClaudeClient(
            null,
            new SeoulitProperties(new SeoulitProperties.Llm("test-key", "", 60), null, null, null, null, null),
            LlmTaskSettingsFixture.create());

    // 네트워크 없이 요청 본문 구성만 확인
    @Test
    void buildsRequestWithLowEffortStructuredOutputAndFallbacks() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.TIMELINE_READING, PipelineStep.S2, "read_timeline_segment", "system prompt",
                        "<video_text>\nhi\n</video_text>", ExtractedPlaceList.class, 4000))
                .rawParams();

        OutputConfig outputConfig = messageCreateParams.outputConfig().orElseThrow();
        assertThat(messageCreateParams.model().asString()).isEqualTo(LlmModelIds.SONNET);
        assertThat(messageCreateParams.maxTokens()).isEqualTo(4000);
        assertThat(outputConfig.effort()).contains(OutputConfig.Effort.LOW);
        assertThat(outputConfig.format()).isPresent();
        assertThat(messageCreateParams._additionalBodyProperties()).containsEntry("fallbacks", JsonValue.from("default"));
        assertThat(messageCreateParams._additionalHeaders().values("anthropic-beta"))
                .containsExactly("server-side-fallback-2026-07-01");
    }

    @Test
    void sendsMediumEffortToHaikuOnlyForExtraction() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.EXTRACTION, PipelineStep.S2, "extract_places", "system prompt", "text",
                        ExtractedPlaceList.class, 4000))
                .rawParams();

        assertThat(messageCreateParams.model().asString()).isEqualTo(LlmModelIds.HAIKU);
        assertThat(messageCreateParams.outputConfig().orElseThrow().effort()).contains(OutputConfig.Effort.MEDIUM);
        assertThat(messageCreateParams._additionalBodyProperties()).doesNotContainKey("fallbacks");
    }

    // 2차 모델이나 환경변수로 Sonnet을 써도 effort는 low
    @Test
    void keepsLowEffortWhenExtractionRunsOnSonnet() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.EXTRACTION, PipelineStep.S2, "extract_places", "system prompt", "text",
                        ExtractedPlaceList.class, 4000), LlmModelIds.SONNET)
                .rawParams();

        assertThat(messageCreateParams.outputConfig().orElseThrow().effort()).contains(OutputConfig.Effort.LOW);
    }

    @Test
    void doesNotSendThinkingToolsOrToolChoice() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.EXTRACTION, PipelineStep.S2, "extract_places", "system prompt", "text", ExtractedPlaceList.class, 4000))
                .rawParams();

        assertThat(messageCreateParams.thinking()).isEmpty();
        assertThat(messageCreateParams.tools()).isEmpty();
        assertThat(messageCreateParams.toolChoice()).isEmpty();
    }

    @Test
    void replacesModelByTaskSettingAndSkipsServerFallbackForHaiku() {
        MockEnvironment environment = new MockEnvironment().withProperty("LLM_MODEL_TIMELINE", LlmModelIds.HAIKU);
        LlmTaskSettings taskSettings = LlmTaskSettingsFixture.create(environment);
        MessageCreateParams messageCreateParams = new ClaudeClient(null, null, taskSettings)
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.TIMELINE_READING, PipelineStep.S2, "read_timeline_segment", "system prompt", "text",
                        ExtractedPlaceList.class, 1500))
                .rawParams();

        assertThat(messageCreateParams.model().asString()).isEqualTo(LlmModelIds.HAIKU);
        assertThat(messageCreateParams._additionalBodyProperties()).doesNotContainKey("fallbacks");
        assertThat(taskSettings.findModel(LlmTask.EXTRACTION)).isEqualTo(LlmModelIds.HAIKU);
    }

    @Test
    void picksDifferentFallbackModelWhenItEqualsPrimaryModel() {
        LlmTaskSettings taskSettings = LlmTaskSettingsFixture.create();

        assertThat(taskSettings.findFallbackModel(LlmTask.TIMELINE_READING)).isEqualTo(LlmModelIds.HAIKU);
        assertThat(taskSettings.findFallbackModel(LlmTask.EXTRACTION)).isEqualTo(LlmModelIds.SONNET);
    }

    @Test
    void cachesSystemPromptOnlyForTimelineReading() {
        MessageCreateParams timelineParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.TIMELINE_READING, PipelineStep.S2, "read_timeline_segment", "system prompt", "text",
                        ExtractedPlaceList.class, 1500))
                .rawParams();

        var systemBlocks = timelineParams.system().orElseThrow().asTextBlockParams();
        assertThat(systemBlocks.get(0).cacheControl()).isPresent();
    }

    @Test
    void sendsThumbnailAsImageBlockBeforeTheText() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        LlmTask.EXTRACTION, PipelineStep.S2, "extract_places+thumbnail", "system prompt", "text", ExtractedPlaceList.class,
                        4000, LlmImage.createFromUrl("https://i.ytimg.com/vi/abc/hqdefault.jpg")))
                .rawParams();

        var contentBlocks = messageCreateParams.messages().get(0).content().asContentBlockParams();
        assertThat(contentBlocks).hasSize(2);
        assertThat(contentBlocks.get(0).isImage()).isTrue();
        assertThat(contentBlocks.get(0).asImage().source().asUrl().url())
                .isEqualTo("https://i.ytimg.com/vi/abc/hqdefault.jpg");
        assertThat(contentBlocks.get(1).isText()).isTrue();
    }

    @Test
    void usesSecondaryModelOnceWhenPrimaryModelFails() {
        List<String> calledModels = new ArrayList<>();
        AtomicBoolean isFallbackNotified = new AtomicBoolean(false);

        String output = claudeClient.callWithModelFallback(
                "claude-opus-5-5",
                ExpansionPropertiesFixture.FALLBACK_MODEL,
                model -> {
                    calledModels.add(model);
                    if (model.equals("claude-opus-5-5")) {
                        throw new SeoulitException(ErrorCode.LLM_FAILED);
                    }
                    return "answer";
                },
                () -> isFallbackNotified.set(true));

        assertThat(output).isEqualTo("answer");
        assertThat(calledModels).containsExactly("claude-opus-5-5", ExpansionPropertiesFixture.FALLBACK_MODEL);
        assertThat(isFallbackNotified).isTrue();
    }

    @Test
    void doesNotUseSecondaryModelWhenPrimarySucceedsOrKeyIsMissing() {
        List<String> calledModels = new ArrayList<>();

        claudeClient.callWithModelFallback("primary", "secondary", model -> {
            calledModels.add(model);
            return "answer";
        }, () -> { });
        assertThat(calledModels).containsExactly("primary");

        assertThatThrownBy(() -> claudeClient.callWithModelFallback("primary", "secondary", model -> {
            throw new SeoulitException(ErrorCode.LLM_NOT_CONFIGURED);
        }, () -> { })).isInstanceOf(SeoulitException.class);
    }

    @Test
    void failsWhenBothModelsFailOrSecondaryIsSameModel() {
        assertThatThrownBy(() -> claudeClient.callWithModelFallback("primary", "secondary", model -> {
            throw new SeoulitException(ErrorCode.LLM_FAILED);
        }, () -> { })).isInstanceOf(SeoulitException.class);

        List<String> calledModels = new ArrayList<>();
        assertThatThrownBy(() -> claudeClient.callWithModelFallback("primary", "primary", model -> {
            calledModels.add(model);
            throw new SeoulitException(ErrorCode.LLM_FAILED);
        }, () -> { })).isInstanceOf(SeoulitException.class);
        assertThat(calledModels).containsExactly("primary");
    }
}
