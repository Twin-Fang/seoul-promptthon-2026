package kr.twinfang.seoulit.placelanguage;

import java.time.Clock;
import kr.twinfang.seoulit.common.DailyCallLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 장소 번역(Claude) 하루 호출 상한: 기본 2,000회 (비용 보호, 넘으면 원문)
 */
@Component
public class PlaceTranslationDailyCallLimiter extends DailyCallLimiter {

    public PlaceTranslationDailyCallLimiter(
            @Value("${seoulit.rate-limit.place-translation-per-day:2000}") int maximumCallsPerDay) {
        super(Clock.systemUTC(), maximumCallsPerDay);
    }
}
