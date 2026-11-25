package kr.twinfang.seoulit.evaluation;

import java.util.List;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.ExtractionOutcome;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.MatchOutcome;
import kr.twinfang.seoulit.evaluation.AccuracyCaseResult.PlaceResult;

/**
 * 평가 세트 전체 지표 (비율은 0~1 소수 셋째 자리, 분모가 0이면 null)
 * 추출: 정밀도 = 맞게 뽑은 곳 / 뽑은 곳(선택 항목 제외), 재현율 = 맞게 뽑은 곳 / 정답 장소
 * 대조: 정밀도 = 정답 항목과 대조 / 채점 대상 대조 전체, 재현율 = 정답 항목과 대조 / 공식 항목이 있는 정답 장소
 * falseMatchCount = 다른 항목과 대조(WRONG_MATCH) + 없는 곳을 대조(FALSE_MATCH)
 * matchDecisionAccuracy = (정답 항목과 대조 + 없는 곳을 미확인으로 둠) / 뽑힌 정답 장소
 * unlabelledMatchCount: 라벨에 없는 곳이 공식 항목과 대조된 수 (옳고 그름을 알 수 없어 지표에서 제외)
 */
public record AccuracyMetrics(
        int expectedPlaceCount,
        int extractedPlaceCount,
        int correctlyExtractedPlaceCount,
        int missedPlaceCount,
        int unexpectedPlaceCount,
        Double extractionPrecision,
        Double extractionRecall,
        int expectedOfficialPlaceCount,
        int correctMatchCount,
        int wrongMatchCount,
        int missedMatchCount,
        int correctUnverifiedCount,
        int falseMatchCount,
        int unlabelledMatchCount,
        Double matchingPrecision,
        Double matchingRecall,
        Double matchDecisionAccuracy) {

    private static final double RATE_ROUNDING_FACTOR = 1000.0;

    public static AccuracyMetrics calculate(List<AccuracyCaseResult> caseResults) {
        List<PlaceResult> placeResults =
                caseResults.stream().flatMap(caseResult -> caseResult.places().stream()).toList();
        int correctlyExtractedCount = countByExtraction(placeResults, ExtractionOutcome.FOUND);
        int missedCount = countByExtraction(placeResults, ExtractionOutcome.MISSED);
        int unexpectedCount = countByExtraction(placeResults, ExtractionOutcome.UNEXPECTED);
        int correctMatchCount = countByMatch(placeResults, MatchOutcome.CORRECT_MATCH);
        int wrongMatchCount = countByMatch(placeResults, MatchOutcome.WRONG_MATCH);
        int missedMatchCount = countByMatch(placeResults, MatchOutcome.MISSED_MATCH);
        int correctUnverifiedCount = countByMatch(placeResults, MatchOutcome.CORRECT_UNVERIFIED);
        int notInOfficialMatchedCount = countByMatch(placeResults, MatchOutcome.FALSE_MATCH);
        int falseMatchCount = wrongMatchCount + notInOfficialMatchedCount;
        int unlabelledMatchCount = (int) placeResults.stream()
                .filter(placeResult -> placeResult.matchOutcome() == MatchOutcome.UNLABELLED
                        && placeResult.matchedContentId() != null)
                .count();
        int expectedOfficialPlaceCount = correctMatchCount + wrongMatchCount + missedMatchCount;
        // 뽑힌 정답 장소 중 대조 판정이 가능한 것 (놓친 곳은 추출 단계의 실패라 제외)
        int judgedFoundPlaceCount = (int) placeResults.stream()
                .filter(placeResult -> placeResult.extractionOutcome() == ExtractionOutcome.FOUND)
                .count();
        return new AccuracyMetrics(
                correctlyExtractedCount + missedCount,
                correctlyExtractedCount + unexpectedCount,
                correctlyExtractedCount,
                missedCount,
                unexpectedCount,
                divide(correctlyExtractedCount, correctlyExtractedCount + unexpectedCount),
                divide(correctlyExtractedCount, correctlyExtractedCount + missedCount),
                expectedOfficialPlaceCount,
                correctMatchCount,
                wrongMatchCount,
                missedMatchCount,
                correctUnverifiedCount,
                falseMatchCount,
                unlabelledMatchCount,
                divide(correctMatchCount, correctMatchCount + falseMatchCount),
                divide(correctMatchCount, expectedOfficialPlaceCount),
                divide(correctMatchCount + correctUnverifiedCount, judgedFoundPlaceCount));
    }

    private static int countByExtraction(List<PlaceResult> placeResults, ExtractionOutcome extractionOutcome) {
        return (int) placeResults.stream()
                .filter(placeResult -> placeResult.extractionOutcome() == extractionOutcome)
                .count();
    }

    private static int countByMatch(List<PlaceResult> placeResults, MatchOutcome matchOutcome) {
        return (int) placeResults.stream().filter(placeResult -> placeResult.matchOutcome() == matchOutcome).count();
    }

    private static Double divide(int numerator, int denominator) {
        if (denominator == 0) {
            return null;
        }
        return Math.round((double) numerator / denominator * RATE_ROUNDING_FACTOR) / RATE_ROUNDING_FACTOR;
    }
}
