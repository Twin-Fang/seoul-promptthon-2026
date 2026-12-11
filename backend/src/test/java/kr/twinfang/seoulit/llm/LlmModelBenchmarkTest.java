package kr.twinfang.seoulit.llm;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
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
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.config.ExpansionPropertiesFixture;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.ReportSummary;
import kr.twinfang.seoulit.extraction.ExtractedPlaceList;
import kr.twinfang.seoulit.extraction.VideoTextSanitizer;
import kr.twinfang.seoulit.matching.PlaceMatchJudgementList;
import kr.twinfang.seoulit.timeline.SegmentReading;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mock.env.MockEnvironment;

/**
 * 단계별 모델 비교 측정 (실제 Claude 호출, 평소 테스트에서는 건너뜀)
 * 요청 파일: [{id, task, userMessage, image(base64, 선택)}] > 모델·사고 설정별 결과를 JSON 줄로 저장
 * LLM_BENCH_REQUESTS=<파일> LLM_BENCH_OUTPUT=<파일> LLM_BENCH_VARIANTS=claude-sonnet-5-5:on,... LLM_API_KEY=...
 */
@EnabledIfEnvironmentVariable(named = "LLM_BENCH_REQUESTS", matches = ".+")
class LlmModelBenchmarkTest {

    private static final int TIMEOUT_SECONDS = 60;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final PromptTemplateLoader promptTemplateLoader = new PromptTemplateLoader();

    @Test
    void comparesModelsOnSameRequests() throws Exception {
        JsonNode requests = objectMapper.readTree(Path.of(System.getenv("LLM_BENCH_REQUESTS")).toFile());
        List<String> lines = new ArrayList<>();
        for (String variant : System.getenv("LLM_BENCH_VARIANTS").split(",")) {
            String[] parts = variant.split(":");
            for (JsonNode request : requests) {
                lines.add(objectMapper.writeValueAsString(run(request, parts[0], parts[1])));
                Files.write(Path.of(System.getenv("LLM_BENCH_OUTPUT")), lines);
            }
        }
    }

    private Map<String, Object> run(JsonNode request, String model, String thinking) {
        LlmTask task = LlmTask.valueOf(request.get("task").asText());
        MockEnvironment environment = new MockEnvironment()
                .withProperty("LLM_MODEL_" + task.getSettingName(), model)
                .withProperty("LLM_THINKING_" + task.getSettingName(), thinking);
        CallTrace callTrace = new CallTrace();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", request.get("id").asText());
        result.put("task", task.name());
        result.put("model", model);
        result.put("thinking", thinking);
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
        };
        Class<?> outputType = switch (task) {
            case EXTRACTION -> ExtractedPlaceList.class;
            case TIMELINE_READING -> SegmentReading.class;
            case MATCH_JUDGE -> PlaceMatchJudgementList.class;
            case REPORT_SUMMARY -> ReportSummary.class;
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
