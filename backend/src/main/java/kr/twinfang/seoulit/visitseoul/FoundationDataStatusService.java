package kr.twinfang.seoulit.visitseoul;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.SeoulTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 재단 데이터 동기화 상태 조회: get_sync_status, 10분 메모리 캐시
 */
@Service
@RequiredArgsConstructor
public class FoundationDataStatusService {

    private static final Duration CACHE_DURATION = Duration.ofMinutes(10);

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final CallLogRecorder callLogRecorder;
    private FoundationDataStatus cachedStatus;
    private Instant cachedAt;

    /**
     * 현재 상태 (조회 실패 시 null)
     */
    public synchronized FoundationDataStatus findCurrentStatus() {
        if (cachedStatus != null && cachedAt.plus(CACHE_DURATION).isAfter(Instant.now())) {
            return cachedStatus;
        }
        CallTrace callTrace = new CallTrace();
        Optional<JsonNode> syncStatus = visitSeoulMcpClient.fetchSyncStatus(callTrace);
        callLogRecorder.saveTrace(callTrace, null);
        if (syncStatus.isEmpty()) {
            return null;
        }
        cachedStatus = toFoundationDataStatus(syncStatus.get());
        cachedAt = Instant.now();
        return cachedStatus;
    }

    private FoundationDataStatus toFoundationDataStatus(JsonNode syncStatus) {
        return new FoundationDataStatus(
                SeoulTime.toOffsetDateTime(parseInstant(syncStatus.path("lastSyncedAt").asText(""))),
                syncStatus.path("lastRunStatus").asText(null),
                syncStatus.path("totalFetchedCount").asLong(0),
                syncStatus.path("pendingFailureCount").asLong(0));
    }

    private Instant parseInstant(String instantText) {
        try {
            return instantText.isBlank() ? null : Instant.parse(instantText);
        } catch (DateTimeParseException exception) {
            return null;
        }
    }
}
