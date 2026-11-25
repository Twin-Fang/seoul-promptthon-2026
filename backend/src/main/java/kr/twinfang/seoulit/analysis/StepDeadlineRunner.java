package kr.twinfang.seoulit.analysis;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;
import kr.twinfang.seoulit.config.ExecutorConfig;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;

/**
 * 단계 시간 한도 실행: 한도 안에 끝나면 결과, 넘으면 대체 결과 (원래 작업은 뒤에서 마저 끝남)
 */
@Component
public class StepDeadlineRunner {

    private final ExecutorService stepDeadlineExecutor;

    public StepDeadlineRunner(@Qualifier(ExecutorConfig.STEP_DEADLINE_EXECUTOR) ExecutorService stepDeadlineExecutor) {
        this.stepDeadlineExecutor = stepDeadlineExecutor;
    }

    /**
     * 작업 예외는 그대로 다시 던짐 (시간 초과만 대체 결과로 바꿈)
     */
    public <T> T runWithin(long timeoutMilliseconds, Supplier<T> stepAction, Supplier<T> timeoutFallback) {
        CompletableFuture<T> stepFuture = CompletableFuture.supplyAsync(stepAction, stepDeadlineExecutor);
        try {
            return stepFuture.get(timeoutMilliseconds, TimeUnit.MILLISECONDS);
        } catch (TimeoutException exception) {
            return timeoutFallback.get();
        } catch (ExecutionException exception) {
            if (exception.getCause() instanceof RuntimeException runtimeException) {
                throw runtimeException;
            }
            throw new IllegalStateException(exception.getCause());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return timeoutFallback.get();
        }
    }
}
