package kr.twinfang.seoulit.retention;

import java.time.Instant;
import kr.twinfang.seoulit.common.SeoulTime;

/**
 * 보존 기한 계산: 기준 시각 > 분석 삭제 기준 시각(일 단위), 영상 삭제 기준 시각(개월 단위, 서울 달력)
 * 기준 시각보다 앞선(작은) 행만 삭제 대상, 기준 시각과 같으면 보존
 */
public final class RetentionCutoffCalculator {

    private RetentionCutoffCalculator() {
    }

    public static RetentionCutoff calculate(Instant now, int analysisRetentionDays, int orphanVideoRetentionMonths) {
        if (analysisRetentionDays <= 0 || orphanVideoRetentionMonths <= 0) {
            throw new IllegalArgumentException("Retention periods must be positive");
        }
        Instant analysisCutoff = now.atZone(SeoulTime.ZONE_ID).minusDays(analysisRetentionDays).toInstant();
        Instant orphanVideoCutoff =
                now.atZone(SeoulTime.ZONE_ID).minusMonths(orphanVideoRetentionMonths).toInstant();
        return new RetentionCutoff(analysisCutoff, orphanVideoCutoff);
    }

    /**
     * 삭제 기준 시각 2개 (이 시각보다 앞선 행이 대상)
     */
    public record RetentionCutoff(Instant analysisCutoff, Instant orphanVideoCutoff) {

        public boolean isAnalysisExpired(Instant analysisCreatedAt) {
            return analysisCreatedAt.isBefore(analysisCutoff);
        }

        public boolean isOrphanVideoExpired(Instant videoCreatedAt) {
            return videoCreatedAt.isBefore(orphanVideoCutoff);
        }
    }
}
