package kr.twinfang.seoulit.feedback;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
 * 여행자의 "이 결과가 맞나요?" 답 1건 (place_feedback)
 * 검토용 기록일 뿐 집계에는 반영하지 않음 (오매칭 표시는 실무자만)
 */
@Entity
@Table(name = "place_feedback", indexes = @Index(name = "idx_place_feedback_mention", columnList = "place_mention_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PlaceFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "place_mention_id", nullable = false)
    private Long placeMentionId;

    private boolean isCorrect;

    @Column(nullable = false)
    private Instant createdAt;

    public static PlaceFeedback create(Long placeMentionId, boolean isCorrect) {
        PlaceFeedback placeFeedback = new PlaceFeedback();
        placeFeedback.placeMentionId = placeMentionId;
        placeFeedback.isCorrect = isCorrect;
        placeFeedback.createdAt = Instant.now();
        return placeFeedback;
    }
}
