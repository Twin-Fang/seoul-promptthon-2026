package kr.twinfang.seoulit.calllog;

import java.time.Instant;
import java.util.List;
import kr.twinfang.seoulit.video.VideoPlatform;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * call_log 접근: 최근 호출, 대상별 통계
 */
public interface CallLogRepository extends JpaRepository<CallLog, Long> {

    List<CallLog> findTop30ByOrderByCreatedAtDescIdDesc();

    /**
     * 대상별 통계 1행: 호출 수, 평균 시간, 실패 수, 토큰 합 (토큰 기록이 없는 대상은 null)
     */
    @Query("""
            select new kr.twinfang.seoulit.calllog.CallTargetStatistics(
                callLog.target,
                count(callLog),
                avg(callLog.durationMilliseconds),
                sum(case when callLog.isSuccess = false then 1L else 0L end),
                sum(callLog.inputTokens),
                sum(callLog.outputTokens))
            from CallLog callLog
            where callLog.target <> kr.twinfang.seoulit.calllog.CallTarget.FALLBACK
            group by callLog.target
            order by callLog.target
            """)
    List<CallTargetStatistics> summarizeByTarget();

    /**
     * 대체 동작 종류별 실행 횟수: [operation, 횟수]
     */
    @Query("""
            select callLog.operation, count(callLog) from CallLog callLog
            where callLog.target = kr.twinfang.seoulit.calllog.CallTarget.FALLBACK
            group by callLog.operation
            """)
    List<Object[]> countFallbacksByOperation();

    /**
     * 기간 안 완료된 분석(글 붙여 넣기 입력 제외)의 LLM 토큰 합: [입력 합, 출력 합] (기록이 없으면 null)
     */
    @Query("""
            select sum(callLog.inputTokens), sum(callLog.outputTokens) from CallLog callLog
            where callLog.analysisId in (
                select analysis.id from Analysis analysis
                join analysis.video video
                where analysis.createdAt >= :rangeStart and analysis.createdAt < :rangeEnd
                  and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
                  and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + ")")
    List<Object[]> sumTokensOfCompletedAnalyses(
            @Param("rangeStart") Instant rangeStart, @Param("rangeEnd") Instant rangeEnd);

    @Modifying
    @Query("delete from CallLog callLog where callLog.analysisId in :analysisIds")
    int deleteByAnalysisIds(@Param("analysisIds") List<Long> analysisIds);

    /**
     * 실패한 LLM 호출 묶음: [operation, errorMessage, 건수, 처음 시각, 마지막 시각]
     */
    @Query("""
            select callLog.operation, callLog.errorMessage, count(callLog), min(callLog.createdAt),
                   max(callLog.createdAt)
            from CallLog callLog
            where callLog.target = kr.twinfang.seoulit.calllog.CallTarget.LLM and callLog.isSuccess = false
            group by callLog.operation, callLog.errorMessage
            order by count(callLog) desc
            """)
    List<Object[]> summarizeLlmFailures();
}
