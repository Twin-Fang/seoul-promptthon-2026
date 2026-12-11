package kr.twinfang.seoulit.liveinfo;

import java.time.Clock;
import kr.twinfang.seoulit.common.DailyCallLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 데이터 서버 get_transit(버스 도착 등) 하루 호출 상한: 기본 1,000회 (외부 한도)
 */
@Component
public class TransitDailyCallLimiter extends DailyCallLimiter {

    public TransitDailyCallLimiter(@Value("${seoulit.rate-limit.transit-per-day:1000}") int maximumCallsPerDay) {
        super(Clock.systemUTC(), maximumCallsPerDay);
    }
}
