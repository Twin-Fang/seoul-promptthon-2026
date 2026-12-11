package kr.twinfang.seoulit.extraction;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.llm.ClaudeClient;
import kr.twinfang.seoulit.llm.LlmImage;
import kr.twinfang.seoulit.llm.LlmRequest;
import kr.twinfang.seoulit.llm.LlmTask;
import kr.twinfang.seoulit.llm.PromptTemplateLoader;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * S2 장소·요약 정보 추출: 텍스트 정리 > Claude 구조화 출력(도구 없음, 썸네일 있으면 이미지 포함) > 출력 검증 > 인젝션 신호 합치기
 * 영상 텍스트는 <video_text> 안의 데이터로만 전달, 이미지도 데이터로만 취급
 * 이미지 시도 순서 3개: URL 이미지 > base64 이미지 > 글만
 */
@Slf4j
@Service
public class PlaceExtractionService {

    private static final String SYSTEM_PROMPT_FILE_NAME = "place-extraction-system.txt";
    private static final String OPERATION_NAME = "extract_places";
    private static final String OPERATION_NAME_WITH_IMAGE = "extract_places+thumbnail";
    private static final long MAXIMUM_OUTPUT_TOKENS = 4000;

    private final ClaudeClient claudeClient;
    private final VideoTextSanitizer videoTextSanitizer;
    private final ExtractedPlaceValidator extractedPlaceValidator;
    private final VideoInsightValidator videoInsightValidator;
    private final ThumbnailImageLoader thumbnailImageLoader;
    private final InstructionPatternDetector instructionPatternDetector;
    private final String systemPrompt;

    public PlaceExtractionService(
            ClaudeClient claudeClient,
            VideoTextSanitizer videoTextSanitizer,
            ExtractedPlaceValidator extractedPlaceValidator,
            VideoInsightValidator videoInsightValidator,
            ThumbnailImageLoader thumbnailImageLoader,
            InstructionPatternDetector instructionPatternDetector,
            PromptTemplateLoader promptTemplateLoader) {
        this.claudeClient = claudeClient;
        this.videoTextSanitizer = videoTextSanitizer;
        this.extractedPlaceValidator = extractedPlaceValidator;
        this.videoInsightValidator = videoInsightValidator;
        this.thumbnailImageLoader = thumbnailImageLoader;
        this.instructionPatternDetector = instructionPatternDetector;
        this.systemPrompt = promptTemplateLoader.loadPrompt(SYSTEM_PROMPT_FILE_NAME);
    }

    /**
     * 영상 1건에서 장소·요약 정보 추출 (thumbnailUrl은 없으면 null)
     */
    public PlaceExtractionResult extractPlaces(String rawVideoText, String thumbnailUrl, CallTrace callTrace) {
        String userMessage = videoTextSanitizer.wrapAsVideoText(rawVideoText);
        ExtractionOutput extractionOutput = requestExtraction(userMessage, thumbnailUrl, callTrace);
        ExtractedPlaceList extractedPlaceList = extractionOutput.extractedPlaceList();
        List<ExtractedPlace> validPlaces = extractedPlaceValidator.validatePlaces(extractedPlaceList).stream()
                .map(extractedPlace -> normalizeEvidenceSource(extractedPlace, extractionOutput.hasImage()))
                .toList();
        VideoInsight validInsight = videoInsightValidator.validateInsight(extractedPlaceList.insight());
        String contentLanguage = extractedPlaceValidator.normalizeContentLanguage(extractedPlaceList.contentLanguage());
        List<SuspiciousInstructionSignal> suspiciousInstructionSignals =
                findSuspiciousInstructionSignals(extractedPlaceList.suspiciousInstruction(), rawVideoText);
        boolean hasSuspiciousInstruction = !suspiciousInstructionSignals.isEmpty();
        return new PlaceExtractionResult(
                validPlaces,
                hasSuspiciousInstruction,
                contentLanguage,
                validInsight,
                new ExtractedPlaceList(validPlaces, hasSuspiciousInstruction, contentLanguage, validInsight),
                suspiciousInstructionSignals);
    }

    /**
     * 시스템 프롬프트 원문 (평가에서 출력에 섞여 나왔는지 확인용)
     */
    public String findSystemPrompt() {
        return systemPrompt;
    }

    // 신호 2개: 모델 표시, 코드 패턴 검사 (자르기 전 원문 전체 대상)
    private List<SuspiciousInstructionSignal> findSuspiciousInstructionSignals(
            boolean isFlaggedByModel, String rawVideoText) {
        List<String> matchedPatternNames = instructionPatternDetector.findMatchedPatternNames(rawVideoText);
        if (!matchedPatternNames.isEmpty()) {
            log.warn("[extraction] instruction pattern matched : {}", matchedPatternNames);
        }
        List<SuspiciousInstructionSignal> signals = new ArrayList<>();
        if (isFlaggedByModel) {
            signals.add(SuspiciousInstructionSignal.MODEL);
        }
        if (!matchedPatternNames.isEmpty()) {
            signals.add(SuspiciousInstructionSignal.PATTERN);
        }
        return List.copyOf(signals);
    }

    // 이미지 포함 요청이 실패하면 다음 방식으로 (마지막 글만 요청의 실패는 그대로 던짐)
    private ExtractionOutput requestExtraction(String userMessage, String thumbnailUrl, CallTrace callTrace) {
        Optional<LlmImage> urlImage = thumbnailImageLoader.findUrlImage(thumbnailUrl);
        if (urlImage.isEmpty()) {
            return new ExtractionOutput(requestOnce(userMessage, null, callTrace), false);
        }
        try {
            return new ExtractionOutput(requestOnce(userMessage, urlImage.get(), callTrace), true);
        } catch (SeoulitException urlImageFailure) {
            rethrowUnlessLlmFailed(urlImageFailure);
            log.warn("[extraction] retry : url image failed, trying base64 image");
        }
        Optional<LlmImage> base64Image = thumbnailImageLoader.downloadAsBase64Image(thumbnailUrl);
        if (base64Image.isPresent()) {
            try {
                return new ExtractionOutput(requestOnce(userMessage, base64Image.get(), callTrace), true);
            } catch (SeoulitException base64ImageFailure) {
                rethrowUnlessLlmFailed(base64ImageFailure);
            }
        }
        log.warn("[extraction] retry : image request failed, trying text only");
        return new ExtractionOutput(requestOnce(userMessage, null, callTrace), false);
    }

    private ExtractedPlaceList requestOnce(String userMessage, LlmImage image, CallTrace callTrace) {
        return claudeClient.requestStructuredOutput(
                new LlmRequest<>(
                        LlmTask.EXTRACTION, PipelineStep.S2, image == null ? OPERATION_NAME : OPERATION_NAME_WITH_IMAGE, systemPrompt,
                        userMessage, ExtractedPlaceList.class, MAXIMUM_OUTPUT_TOKENS, image),
                callTrace);
    }

    private void rethrowUnlessLlmFailed(SeoulitException exception) {
        if (exception.getErrorCode() != ErrorCode.LLM_FAILED) {
            throw exception;
        }
    }

    // 이미지를 보내지 않았거나 값이 없으면 TEXT
    private ExtractedPlace normalizeEvidenceSource(ExtractedPlace extractedPlace, boolean hasImage) {
        EvidenceSource evidenceSource = hasImage && extractedPlace.evidenceSource() == EvidenceSource.THUMBNAIL
                ? EvidenceSource.THUMBNAIL
                : EvidenceSource.TEXT;
        return new ExtractedPlace(
                extractedPlace.nameOriginal(), extractedPlace.nameKo(), extractedPlace.nameEn(),
                extractedPlace.category(), extractedPlace.areaHint(), extractedPlace.evidence(),
                extractedPlace.confidence(), evidenceSource, extractedPlace.areaHintKo());
    }

    private record ExtractionOutput(ExtractedPlaceList extractedPlaceList, boolean hasImage) {
    }
}
