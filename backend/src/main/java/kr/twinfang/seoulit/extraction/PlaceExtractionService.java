package kr.twinfang.seoulit.extraction;

import java.util.List;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import org.springframework.stereotype.Service;

/**
 * S2 장소 추출: 텍스트 정리 > Claude 구조화 출력(도구 없음) > 출력 검증
 * 영상 텍스트는 <video_text> 안의 데이터로만 전달
 */
@Service
public class PlaceExtractionService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "place-extraction-system.txt";
    private static final String OPERATION_NAME = "extract_places";
    private static final long MAXIMUM_OUTPUT_TOKENS = 4000;

    private final ClaudeClient claudeClient;
    private final VideoTextSanitizer videoTextSanitizer;
    private final ExtractedPlaceValidator extractedPlaceValidator;
    private final String systemPrompt;

    public PlaceExtractionService(
            ClaudeClient claudeClient,
            VideoTextSanitizer videoTextSanitizer,
            ExtractedPlaceValidator extractedPlaceValidator,
            PromptTemplateLoader promptTemplateLoader) {
        this.claudeClient = claudeClient;
        this.videoTextSanitizer = videoTextSanitizer;
        this.extractedPlaceValidator = extractedPlaceValidator;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 영상 텍스트 1건에서 장소 추출
     */
    public PlaceExtractionResult extractPlaces(String rawVideoText, CallTrace callTrace) {
        String userMessage = videoTextSanitizer.wrapAsVideoText(rawVideoText);
        ExtractedPlaceList extractedPlaceList = claudeClient.requestStructuredOutput(
                new LlmRequest<>(
                        PipelineStep.S2, OPERATION_NAME, systemPrompt, userMessage, ExtractedPlaceList.class,
                        MAXIMUM_OUTPUT_TOKENS),
                callTrace);
        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(extractedPlaceList);
        return new PlaceExtractionResult(
                validPlaces,
                extractedPlaceList.suspiciousInstruction(),
                extractedPlaceValidator.normalizeContentLanguage(extractedPlaceList.contentLanguage()));
    }
}
