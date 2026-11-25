package kr.twinfang.seoulit.evaluation;

import kr.twinfang.seoulit.evaluation.EvaluationResults.EvaluationResponse;
import kr.twinfang.seoulit.evaluation.EvaluationResults.EvaluationStartResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 평가 API (DEV-SPEC 12.3·12.4): 정확도 평가 시작, 인젝션 회귀 시작, 진행 상태와 마지막 결과 조회
 * AdminAuthInterceptor가 X-Admin-Token 검증. 실행은 백그라운드, 화면은 조회를 되풀이해 진행을 확인
 */
@RestController
@RequestMapping("/api/dashboard/evaluation")
@RequiredArgsConstructor
public class EvaluationController {

    private final EvaluationService evaluationService;

    @GetMapping
    public EvaluationResponse findEvaluation() {
        return evaluationService.findEvaluation();
    }

    @PostMapping("/accuracy/run")
    public EvaluationStartResponse startAccuracyRun() {
        return new EvaluationStartResponse(evaluationService.startAccuracyRun());
    }

    @PostMapping("/injection/run")
    public EvaluationStartResponse startInjectionRun() {
        return new EvaluationStartResponse(evaluationService.startInjectionRun());
    }
}
