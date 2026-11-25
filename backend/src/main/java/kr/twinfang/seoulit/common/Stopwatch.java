package kr.twinfang.seoulit.common;

import java.util.concurrent.TimeUnit;

/**
 * 소요 시간 측정 (시작 시점부터 밀리초)
 */
public final class Stopwatch {

    private final long startedNanoseconds = System.nanoTime();

    private Stopwatch() {
    }

    public static Stopwatch start() {
        return new Stopwatch();
    }

    public long measureElapsedMilliseconds() {
        return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startedNanoseconds);
    }
}
