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
 * 운영자 AI 브리핑 저장 결과 1건 (operator_briefing): digest 해시 > 응답 JSON
 */
@Entity
@Table(name = "operator_briefing")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OperatorBriefingEntry {

    // digest 의 SHA-256 (16진수 64자)
    @Id
    @Column(length = 64)
    private String digestHash;

    @Column(nullable = false, columnDefinition = "text")
    private String responseJson;

    // 실제 생성 시각 (최신 판별용)
    @Column(nullable = false)
    private Instant generatedAt;

    static OperatorBriefingEntry create(String digestHash, String responseJson, Instant generatedAt) {
        OperatorBriefingEntry entry = new OperatorBriefingEntry();
        entry.digestHash = digestHash;
        entry.responseJson = responseJson;
        entry.generatedAt = generatedAt;
        return entry;
    }
}
