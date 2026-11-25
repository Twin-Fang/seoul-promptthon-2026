package kr.twinfang.seoulit.llm;

import static org.assertj.core.api.Assertions.assertThat;

import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.extraction.ExtractedPlaceList;
import org.junit.jupiter.api.Test;

class ClaudeClientRequestTest {

    private final ClaudeClient claudeClient = new ClaudeClient(
            null,
            new SeoulitProperties(new SeoulitProperties.Llm("test-key", "", 60), null, null, null, null, null, null));

    // 네트워크 없이 요청 본문 구성만 확인
    @Test
    void buildsRequestWithLowEffortStructuredOutputAndFallbacks() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        PipelineStep.S2, "extract_places", "system prompt", "<video_text>\nhi\n</video_text>",
                        ExtractedPlaceList.class, 4000))
                .rawParams();

        OutputConfig outputConfig = messageCreateParams.outputConfig().orElseThrow();
        assertThat(messageCreateParams.model().asString()).isEqualTo("claude-opus-5-5");
        assertThat(messageCreateParams.maxTokens()).isEqualTo(4000);
        assertThat(outputConfig.effort()).contains(OutputConfig.Effort.LOW);
        assertThat(outputConfig.format()).isPresent();
        assertThat(messageCreateParams._additionalBodyProperties()).containsEntry("fallbacks", JsonValue.from("default"));
        assertThat(messageCreateParams._additionalHeaders().values("anthropic-beta"))
                .containsExactly("server-side-fallback-2026-07-01");
    }

    @Test
    void doesNotSendThinkingToolsOrToolChoice() {
        MessageCreateParams messageCreateParams = claudeClient
                .buildMessageCreateParams(new LlmRequest<>(
                        PipelineStep.S2, "extract_places", "system prompt", "text", ExtractedPlaceList.class, 4000))
                .rawParams();

        assertThat(messageCreateParams.thinking()).isEmpty();
        assertThat(messageCreateParams.tools()).isEmpty();
        assertThat(messageCreateParams.toolChoice()).isEmpty();
    }
}
