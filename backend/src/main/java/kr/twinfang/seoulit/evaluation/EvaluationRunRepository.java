package kr.twinfang.seoulit.evaluation;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * evaluation_run 접근: 종류별 가장 최근 실행
 */
public interface EvaluationRunRepository extends JpaRepository<EvaluationRun, Long> {

    Optional<EvaluationRun> findFirstByKindOrderByIdDesc(EvaluationKind kind);
}
