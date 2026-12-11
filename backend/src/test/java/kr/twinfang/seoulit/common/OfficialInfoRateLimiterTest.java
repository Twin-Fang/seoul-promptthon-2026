package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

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
