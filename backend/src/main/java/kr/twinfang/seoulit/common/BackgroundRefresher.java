package kr.twinfang.seoulit.common;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

/**
 * 뒤 갱신 시작 관문: 이미 실행 중이거나 최근에 시작했으면 건너뜀, 실패는 호출자가 정한 처리로 넘김
 * 저장본을 먼저 반환하는 캐시(stale-while-revalidate)가 공통으로 사용
 */
public class BackgroundRefresher {

    private final Clock clock;
    // 갱신 시작 최소 간격
    private final Duration minimumInterval;
    private final Executor executor;
    private final Consumer<RuntimeException> onFailure;
    private final AtomicBoolean isRunning = new AtomicBoolean();
    private volatile Instant lastStartedAt = Instant.MIN;

    public BackgroundRefresher(
            Clock clock, Duration minimumInterval, Executor executor, Consumer<RuntimeException> onFailure) {
        this.clock = clock;
        this.minimumInterval = minimumInterval;
        this.executor = executor;
        this.onFailure = onFailure;
    }

    /**
     * 갱신 작업 시작: 간격 안이거나 실행 중이면 시작하지 않음
     */
    public void startIfDue(Runnable refreshTask) {
        Instant now = clock.instant();
        if (now.isBefore(lastStartedAt.plus(minimumInterval)) || !isRunning.compareAndSet(false, true)) {
            return;
        }
        lastStartedAt = now;
        try {
            executor.execute(() -> {
                try {
                    refreshTask.run();
                } catch (RuntimeException failure) {
                    onFailure.accept(failure);
                } finally {
                    isRunning.set(false);
                }
            });
        } catch (RuntimeException failure) {
            // 실행기가 거절하면 실행 중 표시를 풀고 호출자에게 알림
            isRunning.set(false);
            throw failure;
        }
    }
}
