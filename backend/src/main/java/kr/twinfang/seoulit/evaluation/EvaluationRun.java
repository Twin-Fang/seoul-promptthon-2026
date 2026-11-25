package kr.twinfang.seoulit.evaluation;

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
 * 평가 실행 1회 (evaluation_run): 결과 전체를 JSON으로 보관, 화면은 종류별 가장 최근 것만 사용
 * 분석(analysis)과 별도 테이블이라 주간 리포트·엔진 통계에 섞이지 않음
 */
@Entity
@Table(name = "evaluation_run", indexes = @Index(name = "idx_evaluation_run_kind", columnList = "kind"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EvaluationRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EvaluationKind kind;

    @Column(nullable = false)
    private Instant createdAt;

    // AccuracyRunResult 또는 InjectionRunResult JSON
    @Column(nullable = false, columnDefinition = "text")
    private String resultJson;

    public static EvaluationRun create(EvaluationKind kind, String resultJson) {
        EvaluationRun evaluationRun = new EvaluationRun();
        evaluationRun.kind = kind;
        evaluationRun.createdAt = Instant.now();
        evaluationRun.resultJson = resultJson;
        return evaluationRun;
    }
}
