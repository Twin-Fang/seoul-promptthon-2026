package kr.twinfang.seoulit.savedplace;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * saved_place 접근
 */
public interface SavedPlaceRepository extends JpaRepository<SavedPlace, Long> {

    boolean existsByClientHashAndPlaceName(String clientHash, String placeName);

    long countByClientHash(String clientHash);

    /**
     * 기준 시각 이후의 하트, 최근 순
     */
    List<SavedPlace> findByCreatedAtGreaterThanEqualOrderByCreatedAtDescIdDesc(Instant rangeStart);

    @Transactional
    @Modifying
    @Query("delete from SavedPlace saved where saved.clientHash = :clientHash and saved.placeName = :placeName")
    int deleteByClientHashAndPlaceName(
            @Param("clientHash") String clientHash, @Param("placeName") String placeName);

    @Modifying
    @Query("delete from SavedPlace saved where saved.createdAt < :cutoff")
    int deleteCreatedBefore(@Param("cutoff") Instant cutoff);
}
