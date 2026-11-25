package kr.twinfang.seoulit.dashboard;

import java.util.List;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.calllog.CallLog;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTargetStatistics;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.KeyStatus;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.RecentCall;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.TargetCallSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 엔진 상태: 키 설정 여부, 분석 수·매칭률·평균 시간, 대상별 호출 통계, 최근 호출
 */
@Service
@RequiredArgsConstructor
public class EngineStatusService {

    private static final double RATE_ROUNDING_FACTOR = 100.0;

    private final SeoulitProperties seoulitProperties;
    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final CallLogRecorder callLogRecorder;

    @Transactional(readOnly = true)
    public EngineStatusResponse findEngineStatus() {
        long extractedPlaceCount = placeMentionRepository.count();
        long matchedPlaceCount = placeMentionRepository.countByMatchStatus(MatchStatus.MATCHED);
        Double averageElapsedMilliseconds = analysisRepository.findAverageElapsedMilliseconds();
        return new EngineStatusResponse(
                new KeyStatus(
                        seoulitProperties.llm().isConfigured(),
                        seoulitProperties.youtube().isConfigured(),
                        seoulitProperties.seoulOpenApi().isConfigured()),
                seoulitProperties.llm().model(),
                analysisRepository.countByStatusNot(AnalysisStatus.FAILED),
                matchedPlaceCount,
                extractedPlaceCount,
                calculateMatchRate(matchedPlaceCount, extractedPlaceCount),
                averageElapsedMilliseconds == null ? 0 : Math.round(averageElapsedMilliseconds),
                analysisRepository.countByHasSuspiciousInstructionTrue(),
                callLogRecorder.summarizeByTarget().stream().map(this::toTargetCallSummary).toList(),
                toRecentCalls(callLogRecorder.findRecentCalls()));
    }

    // 추출 장소 중 대조된 비율 (소수 둘째 자리, 추출 0곳이면 0)
    private double calculateMatchRate(long matchedPlaceCount, long extractedPlaceCount) {
        if (extractedPlaceCount == 0) {
            return 0.0;
        }
        return Math.round((double) matchedPlaceCount / extractedPlaceCount * RATE_ROUNDING_FACTOR)
                / RATE_ROUNDING_FACTOR;
    }

    private TargetCallSummary toTargetCallSummary(CallTargetStatistics statistics) {
        return new TargetCallSummary(
                statistics.target().name(),
                statistics.callCount(),
                statistics.averageDurationMilliseconds() == null
                        ? 0
                        : Math.round(statistics.averageDurationMilliseconds()),
                statistics.failureCount(),
                statistics.inputTokens(),
                statistics.outputTokens());
    }

    private List<RecentCall> toRecentCalls(List<CallLog> callLogs) {
        return callLogs.stream()
                .map(callLog -> new RecentCall(
                        SeoulTime.toOffsetDateTime(callLog.getCreatedAt()),
                        callLog.getPipelineStep().name(),
                        callLog.getTarget().name(),
                        callLog.getOperation(),
                        callLog.getDurationMilliseconds(),
                        callLog.getResultCount(),
                        callLog.isSuccess()))
                .toList();
    }
}
