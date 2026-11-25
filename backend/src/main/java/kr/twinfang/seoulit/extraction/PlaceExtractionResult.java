package kr.twinfang.seoulit.extraction;

import java.util.List;

/**
 * S2 결과(검증 후): 장소 목록, 인젝션 의심 여부, 텍스트 언어
 */
public record PlaceExtractionResult(
        List<ExtractedPlace> places, boolean hasSuspiciousInstruction, String contentLanguage) {
}
