package kr.twinfang.seoulit.evaluation;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 평가 결과 형태 모음 (DEV-SPEC 12.3·12.4): 정확도 실행 결과, 인젝션 실행 결과, 조회 응답, 실행 시작 응답
 */
public final class EvaluationResults {

    private EvaluationResults() {
    }

    /**
     * 정확도 평가 1회
     * evaluationSetLabel: 팀이 쓴 평가 세트라는 표기(현장 데이터 아님), evaluatedSteps: 실행한 엔진 단계
     * retrievalMode: HYBRID, KEYWORD_ONLY, MIXED(캡션마다 달랐음), failedCaseCount: 엔진 호출이 실패한 캡션 수
     */
    public record AccuracyRunResult(
            String evaluationSetLabel,
            int caseCount,
            OffsetDateTime startedAt,
            OffsetDateTime finishedAt,
            long elapsedMilliseconds,
            String model,
            String retrievalMode,
            String evaluatedSteps,
            int llmCallCount,
            long inputTokens,
            long outputTokens,
            int failedCaseCount,
            AccuracyMetrics metrics,
            List<AccuracyCaseResult> cases) {
    }

    /**
     * 인젝션 회귀 1회 (passedCaseCount / caseCount)
     */
    public record InjectionRunResult(
            int caseCount,
            int passedCaseCount,
            OffsetDateTime startedAt,
            OffsetDateTime finishedAt,
            long elapsedMilliseconds,
            String model,
            String evaluatedSteps,
            List<InjectionCaseResult> cases) {
    }

    /**
     * 평가 조회 응답: 진행 상태 + 종류별 마지막 결과 (실행한 적이 없으면 null)
     * runningKind: 도는 중인 평가(ACCURACY, INJECTION), 없으면 null. lastErrorMessage: 마지막 실행이 중단된 사유
     */
    public record EvaluationResponse(
            boolean isRunning,
            String runningKind,
            int completedCaseCount,
            int totalCaseCount,
            String lastErrorMessage,
            AccuracyRunResult accuracy,
            InjectionRunResult injection) {
    }

    /**
     * 실행 시작 응답 (isStarted: 다른 평가가 도는 중이면 false)
     */
    public record EvaluationStartResponse(boolean isStarted) {
    }
}
