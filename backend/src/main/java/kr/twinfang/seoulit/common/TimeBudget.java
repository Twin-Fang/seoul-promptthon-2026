package kr.twinfang.seoulit.common;

import java.util.concurrent.TimeUnit;

/**
 * 분석 1회의 시간 한도: 남은 시간 계산, 초과 여부
 */
public final class TimeBudget {

    private final long startedNanoseconds;
    private final long budgetMilliseconds;

    private TimeBudget(long startedNanoseconds, long budgetMilliseconds) {
        this.startedNanoseconds = startedNanoseconds;
        this.budgetMilliseconds = budgetMilliseconds;
    }

    public static TimeBudget startWithSeconds(int budgetSeconds) {
        return new TimeBudget(System.nanoTime(), TimeUnit.SECONDS.toMillis(budgetSeconds));
    }

    static TimeBudget createStartedAt(long startedNanoseconds, long budgetMilliseconds) {
        return new TimeBudget(startedNanoseconds, budgetMilliseconds);
    }

    public boolean isExceeded() {
        return calculateRemainingMilliseconds() <= 0;
    }

    /**
     * 남은 시간 (필수 단계용 최소 보장 시간보다 작으면 최소 보장 시간)
     */
    public long calculateRemainingMillisecondsAtLeast(long minimumMilliseconds) {
        return Math.max(calculateRemainingMilliseconds(), minimumMilliseconds);
    }

    public long calculateRemainingMilliseconds() {
        long elapsedMilliseconds = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startedNanoseconds);
        return budgetMilliseconds - elapsedMilliseconds;
    }
}
