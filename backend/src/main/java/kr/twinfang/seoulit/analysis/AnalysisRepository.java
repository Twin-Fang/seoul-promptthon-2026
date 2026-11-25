package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * analysis 접근: 주간 범위 조회, 엔진 상태 통계
 */
public interface AnalysisRepository extends JpaRepository<Analysis, Long> {

    /**
     * 기간 안의 완료된 분석 (영상 함께 조회, FAILED 제외)
     */
    @Query("""
            select analysis from Analysis analysis
            join fetch analysis.video
            where analysis.createdAt >= :rangeStart and analysis.createdAt < :rangeEnd
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            """)
    List<Analysis> findCompletedInRange(@Param("rangeStart") Instant rangeStart, @Param("rangeEnd") Instant rangeEnd);

    long countByStatusNot(AnalysisStatus status);

    long countByHasSuspiciousInstructionTrue();

    @Query("""
            select avg(analysis.elapsedMilliseconds) from Analysis analysis
            where analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            """)
    Double findAverageElapsedMilliseconds();
}
