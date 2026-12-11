package kr.twinfang.seoulit.common;

import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;

/**
 * 같은 키의 동시 요청은 1건만 실행 (서버 1대 기준). 뒤에 온 요청은 결과(또는 오류)를 함께 받음
 */
public class SingleFlight<Result> {

    private final Map<String, CompletableFuture<Result>> runningByKey = new ConcurrentHashMap<>();

    public Result run(String key, Supplier<Result> task, UnaryOperator<Result> toSharedResult) {
        CompletableFuture<Result> ownFuture = new CompletableFuture<>();
        CompletableFuture<Result> runningFuture = runningByKey.putIfAbsent(key, ownFuture);
        if (runningFuture != null) {
            return toSharedResult.apply(join(runningFuture));
        }
        try {
            Result result = task.get();
            ownFuture.complete(result);
            return result;
        } catch (Throwable failure) {
            ownFuture.completeExceptionally(failure);
            throw failure;
        } finally {
            runningByKey.remove(key);
        }
    }

    private Result join(CompletableFuture<Result> runningFuture) {
        try {
            return runningFuture.join();
        } catch (CompletionException exception) {
            if (exception.getCause() instanceof RuntimeException cause) {
                throw cause;
            }
            throw exception;
        }
    }
}
