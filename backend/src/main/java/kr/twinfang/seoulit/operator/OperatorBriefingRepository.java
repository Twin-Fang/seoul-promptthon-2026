package kr.twinfang.seoulit.operator;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * operator_briefing 접근
 */
public interface OperatorBriefingRepository extends JpaRepository<OperatorBriefingEntry, String> {

    Optional<OperatorBriefingEntry> findFirstByOrderByGeneratedAtDesc();

    List<OperatorBriefingEntry> findAllByOrderByGeneratedAtDesc();
}
