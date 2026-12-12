package kr.twinfang.seoulit.operator;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * operator_todo_resolution 접근
 */
public interface OperatorTodoResolutionRepository extends JpaRepository<OperatorTodoResolution, Long> {

    /** 처리 중(되돌리지 않은) 기록: 목록에서 제외할 항목 */
    List<OperatorTodoResolution> findByRevertedAtIsNull();

    boolean existsByPlaceKeyAndListKindAndRevertedAtIsNull(String placeKey, TodoListKind listKind);

    /** 처리 내역: 최근 처리순 */
    List<OperatorTodoResolution> findAllByOrderByResolvedAtDescIdDesc();
}
