package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class DailyCallLimiterTest {

    // 서울 2026-12-12 23:59:00 (UTC 14:59)
    private static final Instant SEOUL_LATE_NIGHT = Instant.parse("2026-12-12T14:59:00Z");

    @Test
    void rejectsCallsOverDailyLimit() {
        DailyCallLimiter limiter = new DailyCallLimiter(Clock.fixed(SEOUL_LATE_NIGHT, ZoneOffset.UTC), 3);

        assertThat(IntStream.range(0, 3).allMatch(callNumber -> limiter.tryAcquire())).isTrue();
        assertThat(limiter.tryAcquire()).isFalse();
        assertThat(limiter.tryAcquire()).isFalse();
    }

    // 날짜 기준은 한국 시간 (UTC 15:00 = 서울 자정)
    @Test
    void resetsCounterWhenSeoulDateChanges() {
        MutableClock clock = new MutableClock(SEOUL_LATE_NIGHT);
        DailyCallLimiter limiter = new DailyCallLimiter(clock, 1);

        assertThat(limiter.tryAcquire()).isTrue();
        assertThat(limiter.tryAcquire()).isFalse();

        clock.moveTo(Instant.parse("2026-12-12T15:00:01Z"));
        assertThat(limiter.tryAcquire()).isTrue();
        assertThat(limiter.tryAcquire()).isFalse();
    }

    @Test
    void neverExceedsLimitUnderConcurrentCalls() throws Exception {
        DailyCallLimiter limiter = new DailyCallLimiter(Clock.fixed(SEOUL_LATE_NIGHT, ZoneOffset.UTC), 100);
        AtomicInteger allowedCount = new AtomicInteger();
        ExecutorService executor = Executors.newFixedThreadPool(16);
        try {
            var futures = IntStream.range(0, 1000)
                    .mapToObj(callNumber -> executor.submit(() -> {
                        if (limiter.tryAcquire()) {
                            allowedCount.incrementAndGet();
                        }
                    }))
                    .toList();
            for (var future : futures) {
                future.get();
            }
        } finally {
            executor.shutdown();
        }

        assertThat(allowedCount.get()).isEqualTo(100);
    }

    private static class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void moveTo(Instant newNow) {
            now = newNow;
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return new MutableClockView(this, zone);
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    // withZone 결과도 원본 시각을 따라가도록 위임
    private static class MutableClockView extends Clock {
        private final Clock source;
        private final java.time.ZoneId zone;

        MutableClockView(Clock source, java.time.ZoneId zone) {
            this.source = source;
            this.zone = zone;
        }

        @Override
        public java.time.ZoneId getZone() {
            return zone;
        }

        @Override
        public Clock withZone(java.time.ZoneId newZone) {
            return new MutableClockView(source, newZone);
        }

        @Override
        public Instant instant() {
            return source.instant();
        }
    }
}
