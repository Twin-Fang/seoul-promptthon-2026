package kr.twinfang.seoulit.operator;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * operator_snapshot 접근
 */
public interface OperatorSnapshotRepository extends JpaRepository<OperatorSnapshotEntry, String> {
}
