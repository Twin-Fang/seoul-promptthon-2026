package kr.twinfang.seoulit.visitseoul;

import java.time.OffsetDateTime;

/**
 * 재단 데이터 기준 정보 (get_sync_status 요약)
 */
public record FoundationDataStatus(
        OffsetDateTime lastSyncedAt, String lastRunStatus, long totalFetchedCount, long pendingFailureCount) {
}
