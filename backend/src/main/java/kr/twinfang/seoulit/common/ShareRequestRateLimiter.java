package kr.twinfang.seoulit.common;

import java.time.Clock;
import org.springframework.stereotype.Component;

/**
 * 공유 결과 조회용 가벼운 속도 제한: IP 해시당 분당 60회 (분석 요청 제한과 기록을 따로 관리)
 */
@Component
public class ShareRequestRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_SHARE_REQUEST_COUNT_PER_WINDOW = 60;

    public ShareRequestRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_SHARE_REQUEST_COUNT_PER_WINDOW);
    }
}
