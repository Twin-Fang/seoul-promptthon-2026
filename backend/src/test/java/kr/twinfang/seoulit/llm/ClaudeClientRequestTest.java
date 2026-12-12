package kr.twinfang.seoulit.llm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.ReportSummary;
import kr.twinfang.seoulit.extraction.ExtractedPlaceList;
import kr.twinfang.seoulit.extraction.VideoTextSanitizer;
import kr.twinfang.seoulit.liveinfo.NowGuide;
import kr.twinfang.seoulit.matching.PlaceMatchJudgementList;
import kr.twinfang.seoulit.timeline.SegmentReading;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.ObjectProvider;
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

    @EnabledIfEnvironmentVariable(named = "LLM_BENCH_REQUESTS", matches = ".+")
    @Nested
    class LlmModelBenchmarkTest {

    private static final int TIMEOUT_SECONDS = 60;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final PromptTemplateLoader promptTemplateLoader = new PromptTemplateLoader();

    @Test
    void comparesModelsOnSameRequests() throws Exception {
        JsonNode requests = objectMapper.readTree(Path.of(System.getenv("LLM_BENCH_REQUESTS")).toFile());
        List<String> lines = new ArrayList<>();
        for (String variant : System.getenv("LLM_BENCH_VARIANTS").split(",")) {
            for (JsonNode request : requests) {
                lines.add(objectMapper.writeValueAsString(run(request, variant)));
                Files.write(Path.of(System.getenv("LLM_BENCH_OUTPUT")), lines);
            }
        }
    }

    private Map<String, Object> run(JsonNode request, String model) {
        LlmTask task = LlmTask.valueOf(request.get("task").asText());
        MockEnvironment environment = new MockEnvironment()
                .withProperty("LLM_MODEL_" + task.getSettingName(), model);
        CallTrace callTrace = new CallTrace();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", request.get("id").asText());
        result.put("task", task.name());
        result.put("model", model);
        long startedAt = System.nanoTime();
        try {
            result.put("output", createClient(environment).requestStructuredOutput(toLlmRequest(task, request), callTrace));
        } catch (Exception exception) {
            result.put("error", String.valueOf(exception.getCause() == null ? exception : exception.getCause()));
        }
        result.put("seconds", (System.nanoTime() - startedAt) / 1e9);
        result.put("calls", callTrace.findAll().stream()
                .map(call -> Arrays.asList(call.operation(), call.inputTokens(), call.outputTokens(), call.errorMessage()))
                .toList());
        return result;
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private LlmRequest<?> toLlmRequest(LlmTask task, JsonNode request) {
        String userMessage = request.get("userMessage").asText();
        String promptFileName = switch (task) {
            case EXTRACTION -> "place-extraction-system.txt";
            case TIMELINE_READING -> "timeline-segment-system.txt";
            case MATCH_JUDGE -> "place-match-judge-system.txt";
            case REPORT_SUMMARY -> "report-summary-system.txt";
            case NOW_GUIDE -> "now-guide-system.txt";
            case PLACE_TRANSLATION -> "place-translation-system.txt";
        };
        Class<?> outputType = switch (task) {
            case EXTRACTION -> ExtractedPlaceList.class;
            case TIMELINE_READING -> SegmentReading.class;
            case MATCH_JUDGE -> PlaceMatchJudgementList.class;
            case REPORT_SUMMARY -> ReportSummary.class;
            case NOW_GUIDE -> NowGuide.class;
            case PLACE_TRANSLATION -> kr.twinfang.seoulit.placelanguage.TranslatedTextList.class;
        };
        long maximumOutputTokens = task == LlmTask.EXTRACTION || task == LlmTask.MATCH_JUDGE ? 4000 : 1500;
        String systemPrompt = promptTemplateLoader.loadPrompt(promptFileName).replace("{{summaryLanguage}}", "한국어");
        if (task == LlmTask.EXTRACTION) {
            userMessage = new VideoTextSanitizer().wrapAsVideoText(userMessage);
        }
        LlmImage image = request.has("image")
                ? LlmImage.createFromBase64(request.get("image").asText(), "image/jpeg")
                : null;
        return new LlmRequest(
                task, PipelineStep.S2, task.name(), systemPrompt, userMessage, outputType, maximumOutputTokens, image);
    }

    @SuppressWarnings("unchecked")
    private ClaudeClient createClient(MockEnvironment environment) {
        AnthropicClient anthropicClient = AnthropicOkHttpClient.builder()
                .apiKey(System.getenv("LLM_API_KEY"))
                .timeout(Duration.ofSeconds(TIMEOUT_SECONDS))
                .maxRetries(0)
                .build();
        ObjectProvider<AnthropicClient> clientProvider = mock(ObjectProvider.class);
        when(clientProvider.getIfAvailable()).thenReturn(anthropicClient);
        // 2차 모델로 넘어가면 비교가 섞이므로 호출 기록의 operation에서 확인
        return new ClaudeClient(
                clientProvider, mock(SeoulitProperties.class),
                new LlmTaskSettings(environment, ExpansionPropertiesFixture.create()));
    }
}
}
