package kr.twinfang.seoulit.analysis;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.video.VideoPlatform;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * analysis 접근: 주간 범위 조회, 엔진 상태 통계
 */
public interface AnalysisRepository extends JpaRepository<Analysis, Long> {

    /**
     * 기간 안의 완료된 분석 (영상 함께 조회, FAILED·글 붙여 넣기 입력 제외)
     */
    @Query("""
            select analysis from Analysis analysis
            join fetch analysis.video video
            where analysis.createdAt >= :rangeStart and analysis.createdAt < :rangeEnd
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION)
    List<Analysis> findCompletedInRange(@Param("rangeStart") Instant rangeStart, @Param("rangeEnd") Instant rangeEnd);

    /**
     * 영상 게시일(없으면 분석일)이 기준 시각 이후인 완료된 분석의 서로 다른 영상 수 (글 붙여 넣기 입력 제외)
     */
    @Query("""
            select count(distinct video.id) from Analysis analysis
            join analysis.video video
            where coalesce(video.publishedAt, analysis.createdAt) >= :since
              and analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION)
    long countDistinctVideosSince(@Param("since") Instant since);

    /**
     * 홈 추천 후보: 요청 언어의 링크 영상 완전 성공 결과 중 의심 지시 없고 장소 2곳 이상인 것
     * 공식 확인 장소 수 > 조회수 > 최신순 (같은 영상의 여러 분석 중복은 호출부가 정리)
     */
    @Query("""
            select new kr.twinfang.seoulit.analysis.InspirationCandidate(
                analysis.id, analysis.shareId, video.id, video.channelTitle, video.thumbnailUrl, video.viewCount,
                count(distinct placeMention.placeKey),
                count(distinct case when placeMention.matchStatus = kr.twinfang.seoulit.analysis.MatchStatus.MATCHED
                    then placeMention.placeKey end))
            from PlaceMention placeMention
            join placeMention.analysis analysis
            join analysis.video video
            where analysis.uiLanguage = :uiLanguage
              and analysis.status = kr.twinfang.seoulit.analysis.AnalysisStatus.SUCCEEDED
              and analysis.isFullResult = true
              and analysis.hasSuspiciousInstruction = false
              and analysis.responseJson is not null
              and analysis.shareId is not null
              and placeMention.isMarkedMismatch = false
              and\s""" + VideoPlatform.LINKED_VIDEO_CONDITION + "\n" + """
            group by analysis.id, analysis.shareId, video.id, video.channelTitle, video.thumbnailUrl, video.viewCount
            having count(distinct placeMention.placeKey) >= :minimumPlaceCount
            order by count(distinct case when placeMention.matchStatus = kr.twinfang.seoulit.analysis.MatchStatus.MATCHED
                    then placeMention.placeKey end) desc,
                coalesce(video.viewCount, 0) desc, analysis.id desc
            """)
    List<InspirationCandidate> findInspirationCandidates(
            @Param("uiLanguage") String uiLanguage,
            @Param("minimumPlaceCount") long minimumPlaceCount,
            Pageable pageable);

    long countByStatusNot(AnalysisStatus status);

    long countByStatusNotAndRetrievalMode(AnalysisStatus status, RetrievalMode retrievalMode);

    /**
     * 같은 입력의 가장 최근 저장 결과 (응답 JSON이 있는 것만)
     */
    Optional<Analysis> findFirstByInputKeyAndResponseJsonIsNotNullOrderByIdDesc(String inputKey);

    Optional<Analysis> findByShareId(String shareId);

    @Query("select analysis from Analysis analysis join fetch analysis.video where analysis.shareId in :shareIds")
    List<Analysis> findWithVideoByShareIds(@Param("shareIds") List<String> shareIds);

    /**
     * 저장 결과를 여행자가 다시 요청: 요청 수 +1, 방문 의도 신호 켬 (영상당 1번만 점수에 반영)
     */
    @Transactional
    @Modifying
    @Query("""
            update Analysis analysis
            set analysis.requestCount = coalesce(analysis.requestCount, 0) + 1, analysis.isSubmittedByTraveler = true
            where analysis.id = :analysisId
            """)
    void recordTravelerRequest(@Param("analysisId") Long analysisId);

    long countByHasSuspiciousInstructionTrue();

    @Query("""
            select avg(analysis.elapsedMilliseconds) from Analysis analysis
            where analysis.status <> kr.twinfang.seoulit.analysis.AnalysisStatus.FAILED
            """)
    Double findAverageElapsedMilliseconds();

    /**
     * 보존 기한이 지난 분석 ID (상태 무관)
     */
    @Query("select analysis.id from Analysis analysis where analysis.createdAt < :cutoff")
    List<Long> findIdsCreatedBefore(@Param("cutoff") Instant cutoff);

    @Query("select analysis.shareId from Analysis analysis where analysis.id in :analysisIds")
    List<String> findShareIdsByIds(@Param("analysisIds") List<Long> analysisIds);
}
