package kr.twinfang.seoulit.feedback;

import java.time.Clock;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 결과 의견 속도 제한: IP 해시당 분당 20회 (분석 요청 한도와 별도)
 */
@Component
public class PlaceFeedbackRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_FEEDBACK_COUNT_PER_WINDOW = 20;

    public PlaceFeedbackRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_FEEDBACK_COUNT_PER_WINDOW);
    }
}
