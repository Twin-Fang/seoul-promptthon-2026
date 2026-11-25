package kr.twinfang.seoulit.calllog;

import java.util.List;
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
}
