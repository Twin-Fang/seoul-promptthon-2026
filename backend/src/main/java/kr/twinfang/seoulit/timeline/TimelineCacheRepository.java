package kr.twinfang.seoulit.timeline;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * timeline_cache 접근
 */
public interface TimelineCacheRepository extends JpaRepository<TimelineCacheEntry, String> {
}
