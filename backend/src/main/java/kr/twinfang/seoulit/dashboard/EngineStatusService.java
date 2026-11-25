package kr.twinfang.seoulit.dashboard;

import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.AnalysisStatus;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.calllog.CallLog;
import kr.twinfang.seoulit.calllog.CallLogRecorder.LlmFailureStatistics;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTargetStatistics;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.config.SeoulitProperties;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.FallbackCounts;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.KeyStatus;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.LlmFailureGroup;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.RecentCall;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.RetrievalStatistics;
import kr.twinfang.seoulit.dashboard.EngineStatusResponse.TargetCallSummary;
import kr.twinfang.seoulit.rag.EmbeddingClient;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.rag.VectorDatabaseInitializer;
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
    private final SeoulitExpansionProperties expansionProperties;
    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final CallLogRecorder callLogRecorder;
    private final EmbeddingClient embeddingClient;
    private final VectorDatabaseInitializer vectorDatabaseInitializer;

    @Transactional(readOnly = true)
    public EngineStatusResponse findEngineStatus() {
        long extractedPlaceCount = placeMentionRepository.count();
        long matchedPlaceCount = placeMentionRepository.countByMatchStatus(MatchStatus.MATCHED);
        Double averageElapsedMilliseconds = analysisRepository.findAverageElapsedMilliseconds();
        return new EngineStatusResponse(
                new KeyStatus(
                        seoulitProperties.llm().isConfigured(),
                        seoulitProperties.youtube().isConfigured(),
                        seoulitProperties.seoulOpenApi().isConfigured(),
                        embeddingClient.isConfigured(),
                        vectorDatabaseInitializer.isVectorDatabaseReady()),
                seoulitProperties.llm().model(),
                analysisRepository.countByStatusNot(AnalysisStatus.FAILED),
                matchedPlaceCount,
                extractedPlaceCount,
                calculateMatchRate(matchedPlaceCount, extractedPlaceCount),
                averageElapsedMilliseconds == null ? 0 : Math.round(averageElapsedMilliseconds),
                analysisRepository.countByHasSuspiciousInstructionTrue(),
                callLogRecorder.summarizeByTarget().stream().map(this::toTargetCallSummary).toList(),
                toRecentCalls(callLogRecorder.findRecentCalls()),
                findRetrievalStatistics(),
                findFallbackCounts(),
                callLogRecorder.summarizeLlmFailures().stream().map(this::toLlmFailureGroup).toList());
    }

    // operation "extract_places (모델명)" > 작업 이름과 모델명 분리 (괄호가 없으면 1차 모델 호출)
    private LlmFailureGroup toLlmFailureGroup(LlmFailureStatistics statistics) {
        String operation = statistics.operation();
        int modelStartIndex = operation.indexOf(" (");
        boolean hasModelName = modelStartIndex > 0 && operation.endsWith(")");
        String modelName = hasModelName ? operation.substring(modelStartIndex + 2, operation.length() - 1) : null;
        return new LlmFailureGroup(
                hasModelName ? operation.substring(0, modelStartIndex) : operation,
                modelName,
                statistics.errorMessage() == null ? "unknown" : statistics.errorMessage(),
                isDrillModel(modelName, seoulitProperties.llm().model(), expansionProperties.fallback().llmModel()),
                statistics.failureCount(),
                SeoulTime.toOffsetDateTime(statistics.firstOccurredAt()),
                SeoulTime.toOffsetDateTime(statistics.lastOccurredAt()));
    }

    // 점검용 강제 실패 판별: 기록된 모델명이 있고, 지금 설정된 1차·2차 모델 어느 쪽도 아님
    static boolean isDrillModel(String recordedModel, String primaryModel, String secondaryModel) {
        return recordedModel != null && !recordedModel.equals(primaryModel) && !recordedModel.equals(secondaryModel);
    }

    // 검색 방식 기록이 없는 예전 분석은 키워드 검색으로 계산
    private RetrievalStatistics findRetrievalStatistics() {
        long hybridMentionCount = 0;
        long hybridMatchedCount = 0;
        long keywordOnlyMentionCount = 0;
        long keywordOnlyMatchedCount = 0;
        for (Object[] row : placeMentionRepository.countByRetrievalModeAndMatchStatus()) {
            boolean isHybrid = row[0] == RetrievalMode.HYBRID;
            boolean isMatched = row[1] == MatchStatus.MATCHED;
            long mentionCount = (Long) row[2];
            if (isHybrid) {
                hybridMentionCount += mentionCount;
                hybridMatchedCount += isMatched ? mentionCount : 0;
            } else {
                keywordOnlyMentionCount += mentionCount;
                keywordOnlyMatchedCount += isMatched ? mentionCount : 0;
            }
        }
        long hybridAnalysisCount = analysisRepository.countByStatusNotAndRetrievalMode(
                AnalysisStatus.FAILED, RetrievalMode.HYBRID);
        return new RetrievalStatistics(
                hybridAnalysisCount,
                analysisRepository.countByStatusNot(AnalysisStatus.FAILED) - hybridAnalysisCount,
                calculateMatchRate(hybridMatchedCount, hybridMentionCount),
                calculateMatchRate(keywordOnlyMatchedCount, keywordOnlyMentionCount));
    }

    private FallbackCounts findFallbackCounts() {
        Map<String, Long> countByOperation = callLogRecorder.countFallbacksByOperation();
        return new FallbackCounts(
                countFallbacks(countByOperation, FallbackKind.SAVED_RESULT),
                countFallbacks(countByOperation, FallbackKind.SECONDARY_MODEL),
                countFallbacks(countByOperation, FallbackKind.RULE_BASED_JUDGE),
                countFallbacks(countByOperation, FallbackKind.KEYWORD_ONLY_RETRIEVAL),
                countFallbacks(countByOperation, FallbackKind.DEMO_CROWD),
                countFallbacks(countByOperation, FallbackKind.TEMPLATE_SUMMARY));
    }

    private long countFallbacks(Map<String, Long> countByOperation, FallbackKind fallbackKind) {
        return countByOperation.getOrDefault(fallbackKind.getOperationName(), 0L);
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
