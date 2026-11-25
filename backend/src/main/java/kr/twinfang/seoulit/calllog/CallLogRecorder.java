package kr.twinfang.seoulit.calllog;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 외부 호출 기록 저장: 실행 1회 분량을 한 번에 저장, 최근 호출·통계 조회
 */
@Service
@RequiredArgsConstructor
public class CallLogRecorder {

    private final CallLogRepository callLogRepository;

    /**
     * 호출 모음 저장 (분석에 속하지 않는 호출은 analysisId = null)
     */
    @Transactional
    public void saveTrace(CallTrace callTrace, Long analysisId) {
        List<CallLog> callLogs = callTrace.findAll().stream()
                .map(callRecord -> CallLog.from(callRecord, analysisId))
                .toList();
        callLogRepository.saveAll(callLogs);
    }

    @Transactional(readOnly = true)
    public List<CallLog> findRecentCalls() {
        return callLogRepository.findTop30ByOrderByCreatedAtDescIdDesc();
    }

    @Transactional(readOnly = true)
    public List<CallTargetStatistics> summarizeByTarget() {
        return callLogRepository.summarizeByTarget();
    }

    /**
     * 대체 동작 종류(operation 값) > 실행 횟수
     */
    @Transactional(readOnly = true)
    public Map<String, Long> countFallbacksByOperation() {
        Map<String, Long> countByOperation = new HashMap<>();
        callLogRepository.countFallbacksByOperation()
                .forEach(row -> countByOperation.put((String) row[0], (Long) row[1]));
        return countByOperation;
    }

    /**
     * 기간 안 완료된 분석의 LLM 토큰 합 (기록이 없으면 0)
     */
    @Transactional(readOnly = true)
    public TokenUsage sumTokensOfCompletedAnalyses(Instant rangeStart, Instant rangeEnd) {
        Object[] tokenSums = callLogRepository.sumTokensOfCompletedAnalyses(rangeStart, rangeEnd).get(0);
        return new TokenUsage(toLong(tokenSums[0]), toLong(tokenSums[1]));
    }

    /**
     * 실패한 LLM 호출을 작업·사유별로 묶은 통계 (건수 많은 순)
     */
    @Transactional(readOnly = true)
    public List<LlmFailureStatistics> summarizeLlmFailures() {
        return callLogRepository.summarizeLlmFailures().stream()
                .map(row -> new LlmFailureStatistics(
                        (String) row[0], (String) row[1], (Long) row[2], (Instant) row[3], (Instant) row[4]))
                .toList();
    }

    private long toLong(Object numberValue) {
        return numberValue == null ? 0 : ((Number) numberValue).longValue();
    }

    public record TokenUsage(long inputTokens, long outputTokens) {
    }

    public record LlmFailureStatistics(
            String operation, String errorMessage, long failureCount, Instant firstOccurredAt, Instant lastOccurredAt) {
    }
}
