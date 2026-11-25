package kr.twinfang.seoulit.calllog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 외부 호출 1건 기록 (call_log): 엔진 상태 화면, 비용 계산의 근거
 */
@Entity
@Table(name = "call_log", indexes = @Index(name = "idx_call_log_created_at", columnList = "created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CallLog {

    private static final int ERROR_MESSAGE_MAX_LENGTH = 300;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 수집·리포트 호출은 null
    private Long analysisId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 4)
    private PipelineStep pipelineStep;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CallTarget target;

    // videos.list, search_contents 등
    @Column(nullable = false, length = 60)
    private String operation;

    private int durationMilliseconds;

    private int resultCount;

    private Integer inputTokens;

    private Integer outputTokens;

    private boolean isSuccess;

    @Column(length = ERROR_MESSAGE_MAX_LENGTH)
    private String errorMessage;

    @Column(nullable = false)
    private Instant createdAt;

    public static CallLog from(CallRecord callRecord, Long analysisId) {
        CallLog callLog = new CallLog();
        callLog.analysisId = analysisId;
        callLog.pipelineStep = callRecord.pipelineStep();
        callLog.target = callRecord.target();
        callLog.operation = callRecord.operation();
        callLog.durationMilliseconds = callRecord.durationMilliseconds();
        callLog.resultCount = callRecord.resultCount();
        callLog.inputTokens = callRecord.inputTokens();
        callLog.outputTokens = callRecord.outputTokens();
        callLog.isSuccess = callRecord.isSuccess();
        callLog.errorMessage = truncateErrorMessage(callRecord.errorMessage());
        callLog.createdAt = callRecord.createdAt();
        return callLog;
    }

    private static String truncateErrorMessage(String errorMessage) {
        if (errorMessage == null || errorMessage.length() <= ERROR_MESSAGE_MAX_LENGTH) {
            return errorMessage;
        }
        return errorMessage.substring(0, ERROR_MESSAGE_MAX_LENGTH);
    }
}
