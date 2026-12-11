package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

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

    
    @Nested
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

    
    @Nested
    class OfficialInfoRateLimiterTest {

    private static final String CLIENT_ADDRESS = "203.0.113.7";

    private final OfficialInfoRateLimiter officialInfoRateLimiter = new OfficialInfoRateLimiter();
    private final ShareRequestRateLimiter shareRequestRateLimiter = new ShareRequestRateLimiter();

    // 공식 정보 한도(120)를 다 써도 공유 결과·주변 정보 한도(60)는 그대로
    @Test
    void usingUpOfficialInfoLimitLeavesSharedLimitUntouched() {
        for (int requestNumber = 1; requestNumber <= 120; requestNumber++) {
            assertThat(officialInfoRateLimiter.tryAcquire(CLIENT_ADDRESS)).isTrue();
        }
        assertThat(officialInfoRateLimiter.tryAcquire(CLIENT_ADDRESS)).isFalse();

        for (int requestNumber = 1; requestNumber <= 60; requestNumber++) {
            assertThat(shareRequestRateLimiter.tryAcquire(CLIENT_ADDRESS)).isTrue();
        }
        assertThat(shareRequestRateLimiter.tryAcquire(CLIENT_ADDRESS)).isFalse();
    }

    @Test
    void usingUpSharedLimitLeavesOfficialInfoLimitUntouched() {
        for (int requestNumber = 1; requestNumber <= 60; requestNumber++) {
            shareRequestRateLimiter.tryAcquire(CLIENT_ADDRESS);
        }

        assertThat(officialInfoRateLimiter.tryAcquire(CLIENT_ADDRESS)).isTrue();
    }
}

    
    @Nested
    class GeoDistanceCalculatorTest {

    @Test
    void returnsZeroForSamePoint() {
        assertThat(GeoDistanceCalculator.calculateDistanceMeters(37.5796, 126.9770, 37.5796, 126.9770)).isZero();
    }

    @Test
    void calculatesDistanceBetweenGyeongbokgungAndSeoulTower() {
        // 경복궁 > 남산서울타워: 직선 약 3.3km
        double distanceMeters = GeoDistanceCalculator.calculateDistanceMeters(37.5796, 126.9770, 37.5512, 126.9882);

        assertThat(distanceMeters).isCloseTo(3300, within(150.0));
    }

    @Test
    void calculatesOneDegreeOfLatitude() {
        assertThat(GeoDistanceCalculator.calculateDistanceMeters(37.0, 127.0, 38.0, 127.0))
                .isCloseTo(111_195, within(100.0));
    }

    @Test
    void isSymmetric() {
        double forwardMeters = GeoDistanceCalculator.calculateDistanceMeters(37.57, 126.99, 37.51, 127.10);
        double backwardMeters = GeoDistanceCalculator.calculateDistanceMeters(37.51, 127.10, 37.57, 126.99);

        assertThat(forwardMeters).isCloseTo(backwardMeters, within(0.001));
    }
}

    
    @Nested
    class ClientKeyResolverTest {

    @Test
    void behindPrivateProxiesUsesRightmostPublicAddress() {
        MockHttpServletRequest request = request("172.17.0.1", "1.2.3.4, 203.0.113.9, 172.17.0.1");

        assertThat(ClientKeyResolver.resolveClientAddress(request)).isEqualTo("203.0.113.9");
    }

    @Test
    void ignoresForwardedHeaderOfDirectPublicRequest() {
        MockHttpServletRequest request = request("203.0.113.9", "1.2.3.4");

        assertThat(ClientKeyResolver.resolveClientAddress(request)).isEqualTo("203.0.113.9");
        assertThat(ClientKeyResolver.toClientKey(request)).hasSize(64).doesNotContain("203.0.113.9");
    }

    private MockHttpServletRequest request(String remoteAddress, String forwardedFor) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(remoteAddress);
        request.addHeader("X-Forwarded-For", forwardedFor);
        return request;
    }
}

    
    @Nested
    class SecureImageUrlTest {

    @Test
    void upgradesHttpToHttps() {
        assertThat(SecureImageUrl.from("http://tong.visitkorea.or.kr/a.jpg"))
                .isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
    }

    @Test
    void keepsHttps() {
        assertThat(SecureImageUrl.from("https://culture.seoul.go.kr/a.jpg"))
                .isEqualTo("https://culture.seoul.go.kr/a.jpg");
    }

    @Test
    void returnsNullForNullEmptyOrOtherSchemes() {
        assertThat(SecureImageUrl.from(null)).isNull();
        assertThat(SecureImageUrl.from("")).isNull();
        assertThat(SecureImageUrl.from("ftp://example.com/a.jpg")).isNull();
    }
}
}
