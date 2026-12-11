package kr.twinfang.seoulit.profile;

import java.time.Clock;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 익명 프로필 저장 속도 제한: IP 해시당 분당 5회 (분석 요청 한도와 별도, 해시는 메모리에만)
 */
@Component
public class AnonymousProfileRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_PROFILE_COUNT_PER_WINDOW = 5;

    public AnonymousProfileRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_PROFILE_COUNT_PER_WINDOW);
    }
}
