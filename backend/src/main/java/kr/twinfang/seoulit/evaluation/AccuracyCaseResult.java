package kr.twinfang.seoulit.evaluation;

import java.util.List;

/**
 * 평가 캡션 1건의 채점 결과 (isEngineFailed: 엔진 호출이 실패해 정답 장소가 모두 놓친 것으로 채점됨)
 */
public record AccuracyCaseResult(
        String caseId, String language, String caption, boolean isEngineFailed, String failureReason,
        List<PlaceResult> places) {

    /**
     * 장소 1행: 정답 이름(라벨에 없는 곳이면 null), 엔진이 뽑은 이름(놓쳤으면 null), 추출·대조 판정
     */
    public record PlaceResult(
            String expectedName,
            String extractedName,
            ExtractionOutcome extractionOutcome,
            String expectedOfficialTitle,
            String matchedContentId,
            String matchedTitle,
            MatchOutcome matchOutcome) {
    }

    /**
     * 추출 판정: FOUND 정답을 뽑음, MISSED 정답을 놓침, UNEXPECTED 라벨에 없는 곳을 뽑음, OPTIONAL 채점 제외
     */
    public enum ExtractionOutcome {
        FOUND,
        MISSED,
        UNEXPECTED,
        OPTIONAL
    }

    /**
     * 대조 판정
     * CORRECT_MATCH 정답 공식 항목과 대조, WRONG_MATCH 다른 공식 항목과 대조, MISSED_MATCH 공식 항목이 있는데 대조 못 함
     * CORRECT_UNVERIFIED 공식 데이터에 없는 곳을 미확인으로 둠, FALSE_MATCH 없는 곳을 공식 항목과 대조
     * UNLABELLED 라벨이 없어 채점 제외 (라벨에 없는 곳, 선택 항목)
     */
    public enum MatchOutcome {
        CORRECT_MATCH,
        WRONG_MATCH,
        MISSED_MATCH,
        CORRECT_UNVERIFIED,
        FALSE_MATCH,
        UNLABELLED
    }
}
