package kr.twinfang.seoulit.common;

import java.time.Clock;
import org.springframework.stereotype.Component;

/**
 * 재단 공식 정보 조회용 속도 제한: IP 해시당 분당 120회
 * 결과 화면이 카드마다 자동으로 부르므로 공유 결과·주변 정보의 한도와 따로 셈
 */
@Component
public class OfficialInfoRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_OFFICIAL_INFO_REQUEST_COUNT_PER_WINDOW = 120;

    public OfficialInfoRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_OFFICIAL_INFO_REQUEST_COUNT_PER_WINDOW);
    }
}
