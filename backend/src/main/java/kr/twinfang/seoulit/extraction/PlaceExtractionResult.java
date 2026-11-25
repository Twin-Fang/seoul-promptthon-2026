package kr.twinfang.seoulit.extraction;

import java.util.List;

/**
 * S2 결과(검증 후): 장소 목록, 인젝션 의심 여부와 신호, 텍스트 언어, 영상 요약 정보
 * hasSuspiciousInstruction: 모델 표시 또는 코드 패턴 검사 중 하나라도 걸리면 true (suspiciousInstructionSignals에 걸린 쪽)
 * validatedOutput: 검증을 통과한 구조화 출력 (화면의 "AI가 낸 JSON 보기"용)
 */
public record PlaceExtractionResult(
        List<ExtractedPlace> places,
        boolean hasSuspiciousInstruction,
        String contentLanguage,
        VideoInsight insight,
        ExtractedPlaceList validatedOutput,
        List<SuspiciousInstructionSignal> suspiciousInstructionSignals) {
}
