package kr.twinfang.seoulit.calllog;

import java.util.List;
import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * 엔진 실행 1회의 외부 호출 모음 (병렬 단계에서 동시에 추가)
 */
public class CallTrace {

    private final Queue<CallRecord> callRecords = new ConcurrentLinkedQueue<>();

    public void add(CallRecord callRecord) {
        callRecords.add(callRecord);
    }

    public List<CallRecord> findAll() {
        return List.copyOf(callRecords);
    }

    /**
     * 단계의 외부 호출 (대체 동작 기록 제외)
     */
    public List<CallRecord> findByStep(PipelineStep pipelineStep) {
        return callRecords.stream()
                .filter(callRecord -> callRecord.pipelineStep() == pipelineStep && !callRecord.isFallback())
                .toList();
    }

    /**
     * 단계에서 실행된 대체 동작 기록
     */
    public List<CallRecord> findFallbacksByStep(PipelineStep pipelineStep) {
        return callRecords.stream()
                .filter(callRecord -> callRecord.pipelineStep() == pipelineStep && callRecord.isFallback())
                .toList();
    }
}
