package kr.twinfang.seoulit.operator;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 운영자 화면 응답 저장본 1건 (operator_snapshot): 캐시 키 > 응답 JSON (키마다 최신 1건만 보관)
 */
@Entity
@Table(name = "operator_snapshot")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OperatorSnapshotEntry {

    // 캐시 키 (예: todos, areas, 기간 필터가 있으면 areas:4w)
    @Id
    @Column(length = 100)
    private String snapshotKey;

    @Column(nullable = false, columnDefinition = "text")
    private String responseJson;

    // 마지막으로 계산해 저장한 시각
    @Column(nullable = false)
    private Instant savedAt;

    static OperatorSnapshotEntry create(String snapshotKey, String responseJson, Instant savedAt) {
        OperatorSnapshotEntry entry = new OperatorSnapshotEntry();
        entry.snapshotKey = snapshotKey;
        entry.responseJson = responseJson;
        entry.savedAt = savedAt;
        return entry;
    }
}
