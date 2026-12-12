package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import kr.twinfang.seoulit.video.VideoPlatform;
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
            join fetch analysis.video video
            left join fetch placeMention.officialPlace
            where analysis.createdAt >= :rangeStart and analysis.createdAt < :rangeEnd
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + "\n" + """
            order by placeMention.id
            """)
    List<PlaceMention> findCompletedMentionsInRange(
            @Param("rangeStart") Instant rangeStart, @Param("rangeEnd") Instant rangeEnd);

    /**
     * 영상 게시일(없으면 분석일)이 기준 시각 이후인 완료된 분석의 언급 (실패 분석 제외, 오매칭 표시 포함, 분석·영상·공식 장소 함께 조회)
     * 오매칭 제외는 OperatorPlaceCollector가 (영상, 장소) 쌍 단위로 처리
     */
    @Query("""
            select placeMention from PlaceMention placeMention
            join fetch placeMention.analysis analysis
            join fetch analysis.video video
            left join fetch placeMention.officialPlace
            where coalesce(video.publishedAt, analysis.createdAt) >= :since
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + "\n" + """
            order by placeMention.id
            """)
    List<PlaceMention> findCompletedMentionsSince(@Param("since") Instant since);

    /**
     * 같은 영상의 같은 장소 언급 전체 (같은 영상을 여러 번 분석하면 2건 이상)
     */
    @Query("""
            select placeMention from PlaceMention placeMention
            where placeMention.placeKey = :placeKey and placeMention.analysis.video.id = :videoId
            """)
    List<PlaceMention> findByPlaceKeyAndVideoId(@Param("placeKey") String placeKey, @Param("videoId") Long videoId);

    /**
     * 장소 키의 다른 영상 언급 후보: 최신 분석순 (실패 분석, 오매칭 표시, 캡션 입력 제외)
     */
    @Query("""
            select placeMention from PlaceMention placeMention
            join fetch placeMention.analysis analysis
            join fetch analysis.video video
            where placeMention.placeKey = :placeKey
              and placeMention.isMarkedMismatch = false
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and analysis.responseJson is not null
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + "\n" + """
              and video.externalVideoId <> :excludedExternalVideoId
            order by analysis.createdAt desc
            """)
    List<PlaceMention> findShortsCandidatesByPlaceKey(
            @Param("placeKey") String placeKey,
            @Param("excludedExternalVideoId") String excludedExternalVideoId,
            Pageable pageable);

    /**
     * 장소 키별 쇼츠 수: [placeKey, 영상 수] (후보 조건은 findShortsCandidatesByPlaceKey 와 같고 영상 중복은 1건, 없는 키는 행 없음)
     */
    @Query("""
            select placeMention.placeKey, count(distinct video.id)
            from PlaceMention placeMention
            join placeMention.analysis analysis
            join analysis.video video
            where placeMention.placeKey in :placeKeys
              and placeMention.isMarkedMismatch = false
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and analysis.responseJson is not null
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + "\n" + """
            group by placeMention.placeKey
            """)
    List<Object[]> countShortsByPlaceKeys(@Param("placeKeys") Collection<String> placeKeys);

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
