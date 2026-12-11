package kr.twinfang.seoulit.common;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 반복 요청 거르기: 같은 클라이언트 해시 + 같은 대상은 시간 창 안에서 1번만 셈 (기록은 메모리에만)
 */
@Component
public class DuplicateRequestFilter {

    private static final int MAXIMUM_ENTRY_COUNT = 10_000;

    private final Map<String, Long> countedAtByKey = new ConcurrentHashMap<>();
    private final Clock clock;
    private final long windowMilliseconds;

    @Autowired
    public DuplicateRequestFilter(@Value("${seoulit.rate-limit.duplicate-window-seconds:600}") int windowSeconds) {
        this(Clock.systemUTC(), windowSeconds);
    }

    public DuplicateRequestFilter(Clock clock, int windowSeconds) {
        this.clock = clock;
        this.windowMilliseconds = windowSeconds * 1_000L;
    }

    /**
     * 세어도 되는 첫 요청이면 true (클라이언트를 모르면 항상 true)
     */
    public boolean isFirstRequest(String clientKey, String targetKey) {
        if (clientKey == null) {
            return true;
        }
        long nowMilliseconds = clock.millis();
        if (countedAtByKey.size() >= MAXIMUM_ENTRY_COUNT) {
            countedAtByKey.values().removeIf(countedAt -> nowMilliseconds - countedAt >= windowMilliseconds);
        }
        boolean[] isFirst = {false};
        countedAtByKey.compute(clientKey + "|" + targetKey, (key, countedAt) -> {
            if (countedAt != null && nowMilliseconds - countedAt < windowMilliseconds) {
                return countedAt;
            }
            isFirst[0] = true;
            return nowMilliseconds;
        });
        return isFirst[0];
    }
}
