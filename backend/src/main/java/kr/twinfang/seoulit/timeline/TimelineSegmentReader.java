package kr.twinfang.seoulit.timeline;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.Semaphore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.extraction.VideoTextSanitizer;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmImage;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 구간별 판독: 대표 화면 + 들린 말 > Claude 구조화 출력(도구 없음), 구간마다 1호출을 동시에 실행
 * 한 구간이 실패해도 나머지는 진행, 전부 실패하면 오류
 */
@Slf4j
@Component
public class TimelineSegmentReader {

    private static final String SYSTEM_PROMPT_FILE_NAME = "timeline-segment-system.txt";
    private static final String OPERATION_NAME = "read_timeline_segment";
    private static final String FRAME_MEDIA_TYPE = "image/jpeg";
    private static final String NO_SPEECH_TEXT = "(no speech)";
    private static final long MAXIMUM_OUTPUT_TOKENS = 1500;
    // 프롬프트의 장면 설명 언어 자리
    private static final String SUMMARY_LANGUAGE_PLACEHOLDER = "{{summaryLanguage}}";

    private final ClaudeClient claudeClient;
    private final VideoTextSanitizer videoTextSanitizer;
    private final TimelineProperties timelineProperties;
    private final String systemPrompt;

    public TimelineSegmentReader(
            ClaudeClient claudeClient, VideoTextSanitizer videoTextSanitizer, TimelineProperties timelineProperties,
            PromptTemplateLoader promptTemplateLoader) {
        this.claudeClient = claudeClient;
        this.videoTextSanitizer = videoTextSanitizer;
        this.timelineProperties = timelineProperties;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 구간 순서대로 판독 결과 반환 (실패한 구간은 null)
     */
    public List<SegmentReading> readAll(List<AnalyzerSegment> segments, String uiLanguage, CallTrace callTrace) {
        String languagePrompt = systemPrompt.replace(
                SUMMARY_LANGUAGE_PLACEHOLDER, VisitSeoulLanguages.toEnglishName(uiLanguage));
        Semaphore concurrencyLimit = new Semaphore(timelineProperties.readingConcurrency());
        List<Future<SegmentReading>> futures = new ArrayList<>();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (AnalyzerSegment segment : segments) {
                futures.add(executor.submit(() -> readWithLimit(segment, languagePrompt, callTrace, concurrencyLimit)));
            }
        }
        List<SegmentReading> readings = futures.stream().map(this::getOrNull).toList();
        if (!segments.isEmpty() && readings.stream().allMatch(reading -> reading == null)) {
            throw new SeoulitException(ErrorCode.LLM_FAILED);
        }
        return readings;
    }

    private SegmentReading readWithLimit(
            AnalyzerSegment segment, String languagePrompt, CallTrace callTrace, Semaphore concurrencyLimit)
            throws InterruptedException {
        concurrencyLimit.acquire();
        try {
            return read(segment, languagePrompt, callTrace);
        } finally {
            concurrencyLimit.release();
        }
    }

    private SegmentReading read(AnalyzerSegment segment, String languagePrompt, CallTrace callTrace) {
        String speechText = segment.speechText() == null || segment.speechText().isBlank()
                ? NO_SPEECH_TEXT
                : segment.speechText();
        LlmRequest<SegmentReading> request = new LlmRequest<>(
                LlmTask.TIMELINE_READING, PipelineStep.S2, OPERATION_NAME, languagePrompt, videoTextSanitizer.wrapAsVideoText(speechText),
                SegmentReading.class, MAXIMUM_OUTPUT_TOKENS,
                LlmImage.createFromBase64(segment.imageBase64(), FRAME_MEDIA_TYPE));
        return claudeClient.requestStructuredOutput(request, callTrace);
    }

    private SegmentReading getOrNull(Future<SegmentReading> future) {
        try {
            return future.get();
        } catch (Exception exception) {
            log.warn("[timeline reading] segment failed : {}", exception.getClass().getSimpleName());
            return null;
        }
    }
}
