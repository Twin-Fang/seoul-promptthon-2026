package kr.twinfang.seoulit.liveinfo;

import java.time.Clock;
import kr.twinfang.seoulit.common.DailyCallLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 지금 상황 안내(Claude) 하루 호출 상한: 기본 3,000회 (비용 보호, 넘으면 서울시 원문 문구)
 */
@Component
public class NowGuideDailyCallLimiter extends DailyCallLimiter {

    public NowGuideDailyCallLimiter(@Value("${seoulit.rate-limit.now-guide-per-day:3000}") int maximumCallsPerDay) {
        super(Clock.systemUTC(), maximumCallsPerDay);
    }
}
