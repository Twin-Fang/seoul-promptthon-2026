package kr.twinfang.seoulit.dashboard;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 엔진 상태 응답 (DEV-SPEC 6.3 + 11.6·11.9): 키 설정 여부, 누적 지표, 대상별 호출 통계, 최근 호출 30건, 검색 방식 통계, 대체 동작 횟수
 */
public record EngineStatusResponse(
        KeyStatus keys,
        String model,
        long analysisCount,
        long matchedPlaceCount,
        long extractedPlaceCount,
        double matchRate,
        long averageElapsedMilliseconds,
        long suspiciousInstructionCount,
        List<TargetCallSummary> callsByTarget,
        List<RecentCall> recentCalls,
        RetrievalStatistics retrieval,
        FallbackCounts fallbackCounts) {

    /**
     * 키·연동 설정 여부 (isVectorDatabaseConfigured: PostgreSQL 벡터 테이블까지 준비됨)
     */
    public record KeyStatus(
            boolean isLlmConfigured,
            boolean isYoutubeConfigured,
            boolean isSeoulOpenApiConfigured,
            boolean isEmbeddingConfigured,
            boolean isVectorDatabaseConfigured) {
    }

    /**
     * 검색 방식별 분석 수와 대조율 (대조율: 그 방식 분석의 추출 장소 중 대조된 비율)
     */
    public record RetrievalStatistics(
            long hybridAnalysisCount,
            long keywordOnlyAnalysisCount,
            double hybridMatchRate,
            double keywordOnlyMatchRate) {
    }

    /**
     * 대체 동작 종류별 누적 실행 횟수 (DEV-SPEC 11.9)
     */
    public record FallbackCounts(
            long savedResult,
            long secondaryModel,
            long ruleBasedJudge,
            long keywordOnlyRetrieval,
            long demoCrowd,
            long templateSummary) {
    }

    /**
     * 호출 대상 1종 합계 (inputTokens·outputTokens: 토큰 기록이 없는 대상은 null)
     */
    public record TargetCallSummary(
            String target,
            long callCount,
            long averageDurationMilliseconds,
            long failureCount,
            Long inputTokens,
            Long outputTokens) {
    }

    public record RecentCall(
            OffsetDateTime createdAt,
            String pipelineStep,
            String target,
            String operation,
            int durationMilliseconds,
            int resultCount,
            boolean isSuccess) {
    }
}
