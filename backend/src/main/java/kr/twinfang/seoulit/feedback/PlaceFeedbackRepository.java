package kr.twinfang.seoulit.feedback;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * place_feedback 접근
 */
public interface PlaceFeedbackRepository extends JpaRepository<PlaceFeedback, Long> {
}
