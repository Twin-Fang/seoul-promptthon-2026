package kr.twinfang.seoulit.timeline;

import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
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
import java.util.List;
import java.util.stream.Stream;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.extraction.VideoTextSanitizer;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmTaskSettings;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mock.env.MockEnvironment;

/**
 * 판독 단계 수동 측정 (실제 Claude 호출, 평소 테스트에서는 건너뜀)
 * 입력 폴더: 타임라인 응답 또는 분석 서버 응답 JSON > 영상별 호출 수, 시간, 토큰, 장소를 반복 횟수만큼 출력
 * TIMELINE_MEASURE_DIR=<폴더> TIMELINE_MEASURE_RUNS=3 LLM_API_KEY=... ./gradlew test --tests '*ReadingMeasurementTest' -i
 */
@EnabledIfEnvironmentVariable(named = "TIMELINE_MEASURE_DIR", matches = ".+")
class TimelineReadingMeasurementTest {

    private static final int READING_TIMEOUT_SECONDS = 60;
    private static final String DEFAULT_MODEL = "claude-sonnet-5-5";

    @Test
    void measureReadingOfSavedSegments() throws Exception {
        Path inputDirectory = Path.of(System.getenv("TIMELINE_MEASURE_DIR"));
        int runCount = Integer.parseInt(System.getenv().getOrDefault("TIMELINE_MEASURE_RUNS", "1"));
        int concurrency = Integer.parseInt(System.getenv().getOrDefault("TIMELINE_MEASURE_CONCURRENCY", "6"));
        TimelineSegmentReader reader = createReader(concurrency);
        TimelineAssembler assembler = new TimelineAssembler();
        List<Path> inputs;
        try (Stream<Path> files = Files.list(inputDirectory)) {
            inputs = files.filter(path -> path.toString().endsWith(".json")).sorted().toList();
        }
        for (Path input : inputs) {
            List<AnalyzerSegment> segments = readSegments(input);
            for (int run = 1; run <= runCount; run++) {
                CallTrace callTrace = new CallTrace();
                long startedAt = System.nanoTime();
                MergedTimeline timeline = assembler.mergeReadings(segments, reader.readAll(segments, "ko", callTrace));
                double seconds = (System.nanoTime() - startedAt) / 1e9;
                System.out.printf("MEASURE %s run=%d calls=%d failed=%d seconds=%.1f input=%d output=%d places=%s%n",
                        input.getFileName(), run, segments.size(),
                        callTrace.findAll().stream().filter(record -> !record.isSuccess()).count(), seconds,
                        sumTokens(callTrace, CallRecord::inputTokens), sumTokens(callTrace, CallRecord::outputTokens),
                        timeline.places().stream()
                                .map(place -> place.extractedPlace().nameOriginal() + "/"
                                        + place.extractedPlace().nameKo() + "(" + place.appearances().size() + ")")
                                .toList());
            }
        }
    }

    private int sumTokens(CallTrace callTrace, java.util.function.Function<CallRecord, Integer> tokens) {
        return callTrace.findAll().stream().map(tokens).filter(count -> count != null).mapToInt(Integer::intValue).sum();
    }

    private List<AnalyzerSegment> readSegments(Path input) throws Exception {
        List<AnalyzerSegment> segments = new ArrayList<>();
        for (JsonNode node : new ObjectMapper().readTree(input.toFile()).get("segments")) {
            JsonNode image = node.has("imageBase64") ? node.get("imageBase64") : node.get("thumbnailBase64");
            segments.add(new AnalyzerSegment(node.get("startSeconds").asDouble(), node.get("endSeconds").asDouble(),
                    node.get("speechText").asText(), image.asText()));
        }
        return segments;
    }

    @SuppressWarnings("unchecked")
    private TimelineSegmentReader createReader(int concurrency) {
        AnthropicClient anthropicClient = AnthropicOkHttpClient.builder()
                .apiKey(System.getenv("LLM_API_KEY"))
                .timeout(Duration.ofSeconds(READING_TIMEOUT_SECONDS))
                // 운영 설정과 같게 SDK 재시도 끔
                .maxRetries(0)
                .build();
        ObjectProvider<AnthropicClient> clientProvider = mock(ObjectProvider.class);
        when(clientProvider.getIfAvailable()).thenReturn(anthropicClient);
        MockEnvironment environment = new MockEnvironment()
                .withProperty("LLM_MODEL_TIMELINE", System.getenv().getOrDefault("LLM_MODEL", DEFAULT_MODEL));
        ClaudeClient claudeClient = new ClaudeClient(
                clientProvider, mock(SeoulitProperties.class),
                new LlmTaskSettings(environment, mock(SeoulitExpansionProperties.class, RETURNS_DEEP_STUBS)));
        TimelineProperties timelineProperties = mock(TimelineProperties.class);
        when(timelineProperties.readingConcurrency()).thenReturn(concurrency);
        return new TimelineSegmentReader(
                claudeClient, new VideoTextSanitizer(), timelineProperties, new PromptTemplateLoader());
    }
}
