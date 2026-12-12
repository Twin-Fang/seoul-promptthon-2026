package kr.twinfang.seoulit.common;

import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 비용이 드는 분석(LLM·분석 서버 실호출) 상한: 클라이언트별 1시간, 전체 24시간
 * 저장 결과를 돌려주는 요청은 세지 않음, 기록은 메모리에만 (재시작 시 초기화)
 */
@Component
public class AnalysisCostLimiter {

    private static final long CLIENT_WINDOW_MILLISECONDS = 3_600_000;
    private static final long TOTAL_WINDOW_MILLISECONDS = 86_400_000;

    private final Map<String, Deque<Long>> runTimesByClientKey = new HashMap<>();
    private final Deque<Long> totalRunTimes = new ArrayDeque<>();
    private final Clock clock;
    private final int maximumPerClientHour;
    private final int maximumPerDay;

    @Autowired
    public AnalysisCostLimiter(
            @Value("${seoulit.rate-limit.analysis-per-client-hour:1000}") int maximumPerClientHour,
            @Value("${seoulit.rate-limit.analysis-per-day:1000}") int maximumPerDay) {
        this(Clock.systemUTC(), maximumPerClientHour, maximumPerDay);
    }

    public AnalysisCostLimiter(Clock clock, int maximumPerClientHour, int maximumPerDay) {
        this.clock = clock;
        this.maximumPerClientHour = maximumPerClientHour;
        this.maximumPerDay = maximumPerDay;
    }

    /**
     * 실호출 1건 허용 > 기록. 초과 시 ANALYSIS_LIMIT_REACHED (clientKey가 null이면 전체 상한만)
     */
    public synchronized void acquire(String clientKey) {
        long nowMilliseconds = clock.millis();
        removeOlderThan(totalRunTimes, nowMilliseconds - TOTAL_WINDOW_MILLISECONDS);
        runTimesByClientKey.values().removeIf(runTimes -> {
            removeOlderThan(runTimes, nowMilliseconds - CLIENT_WINDOW_MILLISECONDS);
            return runTimes.isEmpty();
        });
        Deque<Long> clientRunTimes = clientKey == null
                ? null
                : runTimesByClientKey.computeIfAbsent(clientKey, key -> new ArrayDeque<>());
        boolean isClientOverLimit = clientRunTimes != null && clientRunTimes.size() >= maximumPerClientHour;
        if (isClientOverLimit || totalRunTimes.size() >= maximumPerDay) {
            throw new SeoulitException(ErrorCode.ANALYSIS_LIMIT_REACHED);
        }
        totalRunTimes.addLast(nowMilliseconds);
        if (clientRunTimes != null) {
            clientRunTimes.addLast(nowMilliseconds);
        }
    }

    private void removeOlderThan(Deque<Long> runTimes, long oldestAllowed) {
        while (!runTimes.isEmpty() && runTimes.peekFirst() <= oldestAllowed) {
            runTimes.pollFirst();
        }
    }
}
