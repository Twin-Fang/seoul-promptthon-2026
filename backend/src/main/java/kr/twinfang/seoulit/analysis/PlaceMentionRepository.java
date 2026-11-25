package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * place_mention 접근: 분석별 조회, 주간 집계용 조회, 매칭 통계
 */
public interface PlaceMentionRepository extends JpaRepository<PlaceMention, Long> {

    @Query("""
            select placeMention from PlaceMention placeMention
            left join fetch placeMention.officialPlace
            where placeMention.analysis.id = :analysisId
            order by placeMention.id
            """)
    List<PlaceMention> findByAnalysisIdWithOfficialPlace(@Param("analysisId") Long analysisId);

    /**
     * 기간 안의 완료된 분석의 언급 (실패 분석 제외, 오매칭 표시 포함, 분석·영상·공식 장소 함께 조회)
     * 오매칭 제외는 WeeklyPlaceAggregator가 (영상, 장소) 쌍 단위로 처리
     */
    @Query("""
            select placeMention from PlaceMention placeMention
            join fetch placeMention.analysis analysis
            join fetch analysis.video
            left join fetch placeMention.officialPlace
            where analysis.createdAt >= :rangeStart and analysis.createdAt < :rangeEnd
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            order by placeMention.id
            """)
    List<PlaceMention> findCompletedMentionsInRange(
            @Param("rangeStart") Instant rangeStart, @Param("rangeEnd") Instant rangeEnd);

    /**
     * 같은 영상의 같은 장소 언급 전체 (같은 영상을 여러 번 분석하면 2건 이상)
     */
    @Query("""
            select placeMention from PlaceMention placeMention
            where placeMention.placeKey = :placeKey and placeMention.analysis.video.id = :videoId
            """)
    List<PlaceMention> findByPlaceKeyAndVideoId(@Param("placeKey") String placeKey, @Param("videoId") Long videoId);

    long countByMatchStatus(MatchStatus matchStatus);

    /**
     * 검색 방식·대조 상태별 언급 수: [retrievalMode(null 가능), matchStatus, 건수] (실패 분석 제외)
     */
    @Query("""
            select analysis.retrievalMode, placeMention.matchStatus, count(placeMention)
            from PlaceMention placeMention join placeMention.analysis analysis
            where analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            group by analysis.retrievalMode, placeMention.matchStatus
            """)
    List<Object[]> countByRetrievalModeAndMatchStatus();

    @Modifying
    @Query("delete from PlaceMention placeMention where placeMention.analysis.id in :analysisIds")
    int deleteByAnalysisIds(@Param("analysisIds") List<Long> analysisIds);
}
