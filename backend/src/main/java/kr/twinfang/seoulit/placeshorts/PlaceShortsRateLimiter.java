package kr.twinfang.seoulit.placeshorts;

import java.time.Clock;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 장소별 쇼츠 조회 속도 제한: IP 해시당 분당 60회 (결과 화면 1개의 장소 카드를 한 번에 조회해도 남는 값)
 */
@Component
public class PlaceShortsRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_LOOKUP_COUNT_PER_WINDOW = 60;

    public PlaceShortsRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_LOOKUP_COUNT_PER_WINDOW);
    }
}
