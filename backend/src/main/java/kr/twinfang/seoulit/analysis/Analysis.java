package kr.twinfang.seoulit.analysis;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import kr.twinfang.seoulit.video.Video;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 엔진 실행 1회 (analysis)
 * is_submitted_by_traveler: 여행자가 직접 넣은 건이면 true (방문 의도 신호)
 */
@Entity
@Table(name = "analysis", indexes = @Index(name = "idx_analysis_created_at", columnList = "created_at"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Analysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "video_id", nullable = false)
    private Video video;

    // en, ko
    @Column(nullable = false, length = 5)
    private String uiLanguage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AnalysisStatus status;

    // 영상 텍스트에 모델을 향한 명령이 있었으면 true
    @Getter(AccessLevel.NONE)
    private boolean hasSuspiciousInstruction;

    private boolean isSubmittedByTraveler;

    private int elapsedMilliseconds;

    @Column(nullable = false)
    private Instant createdAt;

    public static Analysis create(
            Video video,
            String uiLanguage,
            AnalysisStatus status,
            boolean hasSuspiciousInstruction,
            boolean isSubmittedByTraveler,
            long elapsedMilliseconds) {
        Analysis analysis = new Analysis();
        analysis.video = video;
        analysis.uiLanguage = uiLanguage;
        analysis.status = status;
        analysis.hasSuspiciousInstruction = hasSuspiciousInstruction;
        analysis.isSubmittedByTraveler = isSubmittedByTraveler;
        analysis.elapsedMilliseconds = (int) elapsedMilliseconds;
        analysis.createdAt = Instant.now();
        return analysis;
    }

    public boolean hasSuspiciousInstruction() {
        return hasSuspiciousInstruction;
    }
}
