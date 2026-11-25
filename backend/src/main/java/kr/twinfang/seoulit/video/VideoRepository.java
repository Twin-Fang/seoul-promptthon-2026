package kr.twinfang.seoulit.video;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * video 접근: 외부 영상 ID로 조회, 분석 완료 여부
 */
public interface VideoRepository extends JpaRepository<Video, Long> {

    Optional<Video> findByExternalVideoId(String externalVideoId);

    /**
     * 외부 영상 ID의 완료된 분석 수 (FAILED 제외)
     */
    @Query("""
            select count(analysis) from Analysis analysis
            where analysis.video.externalVideoId = :externalVideoId
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            """)
    long countCompletedAnalyses(@Param("externalVideoId") String externalVideoId);

    /**
     * 분석이 하나도 남지 않은 오래된 영상 삭제 > 삭제 건수
     */
    @Modifying
    @Query("""
            delete from Video video
            where video.createdAt < :cutoff
              and not exists (select 1 from Analysis analysis where analysis.video = video)
            """)
    int deleteOrphanVideosCreatedBefore(@Param("cutoff") Instant cutoff);
}
