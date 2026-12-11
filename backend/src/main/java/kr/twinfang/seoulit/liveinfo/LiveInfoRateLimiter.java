package kr.twinfang.seoulit.liveinfo;

import java.time.Clock;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 실시간 정보 속도 제한: IP 해시당 분당 60회 (분석 요청 한도와 별도)
 */
@Component
public class LiveInfoRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_LIVE_INFO_COUNT_PER_WINDOW = 60;

    public LiveInfoRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_LIVE_INFO_COUNT_PER_WINDOW);
    }
}
