package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class RequestRateLimiterTest {

    private final MutableClock clock = new MutableClock();
    private final RequestRateLimiter requestRateLimiter = new RequestRateLimiter(clock);

    @Test
    void allowsFiveRequestsPerMinuteAndRejectsTheSixth() {
        for (int requestNumber = 1; requestNumber <= 5; requestNumber++) {
            assertThat(requestRateLimiter.tryAcquire("203.0.113.7")).isTrue();
        }

        assertThat(requestRateLimiter.tryAcquire("203.0.113.7")).isFalse();
        assertThat(requestRateLimiter.tryAcquire("203.0.113.8")).isTrue();
    }

    @Test
    void allowsAgainAfterTheWindowPasses() {
        for (int requestNumber = 1; requestNumber <= 5; requestNumber++) {
            requestRateLimiter.tryAcquire("203.0.113.7");
        }

        clock.advanceSeconds(61);

        assertThat(requestRateLimiter.tryAcquire("203.0.113.7")).isTrue();
    }

    @Test
    void forgetsAddressHashAfterTenMinutes() {
        requestRateLimiter.tryAcquire("203.0.113.7");
        assertThat(requestRateLimiter.countTrackedAddresses()).isEqualTo(1);

        clock.advanceSeconds(601);
        requestRateLimiter.tryAcquire("203.0.113.9");

        assertThat(requestRateLimiter.countTrackedAddresses()).isEqualTo(1);
    }

    private static final class MutableClock extends Clock {

        private Instant currentInstant = Instant.parse("2026-11-25T06:00:00Z");

        private void advanceSeconds(long seconds) {
            currentInstant = currentInstant.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return currentInstant;
        }
    }
}
