package kr.twinfang.seoulit.savedplace;

import java.time.Clock;
import kr.twinfang.seoulit.common.RequestRateLimiter;
import org.springframework.stereotype.Component;

/**
 * 하트 저장 속도 제한: IP 해시당 분당 60회 (결과 화면 1개의 하트를 한 번에 다시 보내도 남는 값)
 */
@Component
public class SavedPlaceRateLimiter extends RequestRateLimiter {

    private static final int MAXIMUM_SAVE_COUNT_PER_WINDOW = 60;

    public SavedPlaceRateLimiter() {
        super(Clock.systemUTC(), MAXIMUM_SAVE_COUNT_PER_WINDOW);
    }
}
