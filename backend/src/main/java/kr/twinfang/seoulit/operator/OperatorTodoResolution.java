package kr.twinfang.seoulit.operator;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 관리자가 할 일 1건을 처리한 기록 (operator_todo_resolution)
 * 되돌리면 reverted_at 만 채움 (지우지 않아 처리 내역에 남음), reverted_at 이 비어 있는 기록만 목록에서 제외
 */
@Entity
@Table(
        name = "operator_todo_resolution",
        indexes = @Index(name = "idx_operator_todo_resolution_place", columnList = "place_key, list_kind"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OperatorTodoResolution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "place_key", nullable = false, length = 200)
    private String placeKey;

    // 처리 당시 장소 이름 (처리 내역 표시용, 장소가 목록에서 사라져도 보이게)
    @Column(nullable = false, length = 100)
    private String displayName;

    @Enumerated(EnumType.STRING)
    @Column(name = "list_kind", nullable = false, length = 20)
    private TodoListKind listKind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TodoResolutionType resolutionType;

    @Column(nullable = false, length = 300)
    private String reason;

    @Column(nullable = false)
    private Instant resolvedAt;

    // 되돌린 시각 (비어 있으면 처리 중)
    private Instant revertedAt;

    public static OperatorTodoResolution create(
            String placeKey, String displayName, TodoListKind listKind, TodoResolutionType resolutionType,
            String reason) {
        OperatorTodoResolution resolution = new OperatorTodoResolution();
        resolution.placeKey = placeKey;
        resolution.displayName = displayName;
        resolution.listKind = listKind;
        resolution.resolutionType = resolutionType;
        resolution.reason = reason;
        resolution.resolvedAt = Instant.now();
        return resolution;
    }

    public boolean isReverted() {
        return revertedAt != null;
    }

    public void revert() {
        this.revertedAt = Instant.now();
    }
}
