package kr.twinfang.seoulit.profile;

import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * anonymous_profile 접근
 */
public interface AnonymousProfileRepository extends JpaRepository<AnonymousProfile, Long> {

    @Modifying
    @Query("delete from AnonymousProfile profile where profile.createdAt < :cutoff")
    int deleteCreatedBefore(@Param("cutoff") Instant cutoff);
}
