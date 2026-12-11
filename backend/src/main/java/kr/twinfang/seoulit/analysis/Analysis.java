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
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.video.Video;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 엔진 실행 1회 (analysis)
 * is_submitted_by_traveler: 여행자가 직접 넣은 건이면 true (방문 의도 신호)
 */
@Entity
@Table(name = "analysis", indexes = {
    @Index(name = "idx_analysis_created_at", columnList = "created_at"),
    @Index(name = "idx_analysis_input_key", columnList = "input_key")
})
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

    // 공유 주소용 ID (추측 불가 16자, 순번 ID 대신 노출)
    @Column(unique = true, length = 32)
    private String shareId;

    // 저장 결과 조회 키: {영상 ID 또는 캡션 해시 ID}:{화면 언어}
    @Column(length = 120)
    private String inputKey;

    // HYBRID, KEYWORD_ONLY
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private RetrievalMode retrievalMode;

    // S2 요약 정보 JSON: {summary, themes, hashtags, foods, tips}
    @Column(columnDefinition = "text")
    private String insightJson;

    // 성공한 분석의 응답 전체 JSON (저장 결과 대체·공유 조회용, 캡션 원문은 없음)
    @Column(columnDefinition = "text")
    private String responseJson;

    // 대체 없이 끝난 결과면 true (긴 재사용 대상, 예전 행은 null)
    @Getter(AccessLevel.NONE)
    private Boolean isFullResult;

    // 여행자 요청 수 (같은 클라이언트의 반복은 1번, 예전 행은 null)
    private Integer requestCount;

    public static Analysis create(
            Video video,
            String uiLanguage,
            AnalysisStatus status,
            boolean hasSuspiciousInstruction,
            boolean isSubmittedByTraveler,
            long elapsedMilliseconds,
            RetrievalMode retrievalMode,
            String insightJson) {
        Analysis analysis = new Analysis();
        analysis.shareId = ShareIdGenerator.generateShareId();
        analysis.inputKey = AnalysisInputKey.build(video.getExternalVideoId(), uiLanguage);
        analysis.retrievalMode = retrievalMode;
        analysis.insightJson = insightJson;
        analysis.video = video;
        analysis.uiLanguage = uiLanguage;
        analysis.status = status;
        analysis.hasSuspiciousInstruction = hasSuspiciousInstruction;
        analysis.isSubmittedByTraveler = isSubmittedByTraveler;
        analysis.elapsedMilliseconds = (int) elapsedMilliseconds;
        analysis.createdAt = Instant.now();
        return analysis;
    }

    // 재사용 키·완전 여부 지정, 여행자 제출이면 요청 수 1부터
    public void markReusable(String reuseInputKey, boolean isCompleteResult) {
        this.inputKey = reuseInputKey;
        this.isFullResult = isCompleteResult;
        this.requestCount = isSubmittedByTraveler ? 1 : 0;
    }

    public boolean isFullResult() {
        return Boolean.TRUE.equals(isFullResult);
    }

    public void attachResponseSnapshot(String responseJson) {
        this.responseJson = responseJson;
    }

    // 타임라인에서 장소를 새로 찾은 경우
    public void markPlacesFound() {
        this.status = AnalysisStatus.SUCCEEDED;
    }

    public boolean hasSuspiciousInstruction() {
        return hasSuspiciousInstruction;
    }
}
