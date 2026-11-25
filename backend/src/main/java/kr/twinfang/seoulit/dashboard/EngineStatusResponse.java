package kr.twinfang.seoulit.dashboard;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 엔진 상태 응답 (DEV-SPEC 6.3): 키 설정 여부, 누적 지표, 대상별 호출 통계, 최근 호출 30건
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
        List<RecentCall> recentCalls) {

    public record KeyStatus(boolean isLlmConfigured, boolean isYoutubeConfigured, boolean isSeoulOpenApiConfigured) {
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
