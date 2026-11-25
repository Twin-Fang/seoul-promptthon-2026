package kr.twinfang.seoulit.calllog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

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
            group by callLog.target
            order by callLog.target
            """)
    List<CallTargetStatistics> summarizeByTarget();
}
