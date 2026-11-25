package kr.twinfang.seoulit.mcpserver;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.analysis.AnalysisRequest;
import kr.twinfang.seoulit.analysis.AnalysisResponse;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.analysis.AnalysisService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * MCP 도구 extract_places_from_video: 영상 링크·캡션 > 분석 응답을 줄인 JSON (영상, 장소 카드, 인젝션 여부, 공유 ID)
 * 여행자 화면과 같은 엔진(AnalysisService)을 그대로 사용
 */
@Order(1)
@Component
@RequiredArgsConstructor
public class ExtractPlacesToolHandler implements McpToolHandler {

    public static final String TOOL_NAME = "extract_places_from_video";
    private static final String TOOL_DESCRIPTION =
            "Extract real Seoul places from a short-form video (YouTube link and/or pasted caption), verify each"
                    + " against the Seoul Tourism Organization official data, and attach crowd information."
                    + " Provide url or caption_text (at least one).";

    private final AnalysisService analysisService;

    @Override
    public McpToolDefinition findDefinition() {
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("url", Map.of("type", "string", "description", "YouTube video or Shorts link"));
        properties.put("caption_text", Map.of("type", "string", "description", "Caption text pasted from the video"));
        properties.put("language", Map.of(
                "type", "string", "enum", List.of("en", "ko"), "description", "Language of the place cards (default en)"));
        Map<String, Object> inputSchema = new LinkedHashMap<>();
        inputSchema.put("type", "object");
        inputSchema.put("properties", properties);
        inputSchema.put("additionalProperties", false);
        return new McpToolDefinition(TOOL_NAME, TOOL_DESCRIPTION, inputSchema);
    }

    @Override
    public Object callTool(JsonNode toolArguments) {
        AnalysisResponse analysisResponse = analysisService.analyzeTravelerSubmission(new AnalysisRequest(
                toolArguments.path("url").asText(null),
                toolArguments.path("caption_text").asText(null),
                toolArguments.path("language").asText(null)));
        return toToolOutput(analysisResponse);
    }

    // 분석 응답 > 줄인 출력 (처리 과정·후보 목록·모델 출력 원문은 뺌)
    static Map<String, Object> toToolOutput(AnalysisResponse analysisResponse) {
        Map<String, Object> toolOutput = new LinkedHashMap<>();
        toolOutput.put("analysisId", analysisResponse.analysisId());
        toolOutput.put("shareId", analysisResponse.shareId());
        toolOutput.put("status", analysisResponse.status());
        toolOutput.put("isCachedResult", analysisResponse.isCachedResult());
        toolOutput.put("hasSuspiciousInstruction", analysisResponse.hasSuspiciousInstruction());
        toolOutput.put("retrievalMode", analysisResponse.retrievalMode());
        toolOutput.put("video", analysisResponse.video());
        toolOutput.put("insight", analysisResponse.insight());
        toolOutput.put("places", analysisResponse.places().stream()
                .map(ExtractPlacesToolHandler::toPlaceOutput)
                .toList());
        return toolOutput;
    }

    private static Map<String, Object> toPlaceOutput(PlaceCard placeCard) {
        Map<String, Object> placeOutput = new LinkedHashMap<>();
        placeOutput.put("nameOriginal", placeCard.nameOriginal());
        placeOutput.put("displayName", placeCard.displayName());
        placeOutput.put("category", placeCard.category());
        placeOutput.put("evidence", placeCard.evidence());
        placeOutput.put("evidenceSource", placeCard.evidenceSource());
        placeOutput.put("confidence", placeCard.confidence());
        placeOutput.put("matchStatus", placeCard.matchStatus());
        placeOutput.put("official", placeCard.official());
        placeOutput.put("realtime", placeCard.realtime());
        placeOutput.put("realtimeUnavailableReason", placeCard.realtimeUnavailableReason());
        placeOutput.put("mapLinks", placeCard.mapLinks());
        return placeOutput;
    }
}
