package kr.twinfang.seoulit.operator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * 기동 시 예열: 할 일·뜨는 지역 저장본을 미리 읽고 뒤 갱신 시작 (운영 설정에서만 켬)
 * 저장본이 있으면 첫 요청부터 바로 응답, 없으면 여기서 미리 계산
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "seoulit.operator.snapshot-warm-up", havingValue = "true")
public class OperatorSnapshotWarmUp {

    private final OperatorTodoService operatorTodoService;
    private final OperatorAreaService operatorAreaService;

    // 기동을 막지 않도록 별도 스레드에서 실행
    @EventListener(ApplicationReadyEvent.class)
    public void warmUp() {
        Thread warmUpThread = new Thread(this::loadSnapshots, "operator-snapshot-warm-up");
        warmUpThread.setDaemon(true);
        warmUpThread.start();
    }

    private void loadSnapshots() {
        try {
            operatorTodoService.findTodos();
            operatorAreaService.findAreas();
            log.info("[operator snapshot] warm-up done");
        } catch (RuntimeException failure) {
            log.warn("[operator snapshot] warm-up failed : {}", failure.getClass().getSimpleName());
        }
    }
}
