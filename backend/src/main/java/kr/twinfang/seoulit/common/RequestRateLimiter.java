package kr.twinfang.seoulit.common;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * 요청 속도 제한: IP 해시(SHA-256)당 분당 횟수 제한 (분석 요청 기본 20회), 기록은 메모리에 10분
 * IP 원문은 저장하지 않음 (해시만 보관)
 */
@Primary
@Component
public class RequestRateLimiter {

    // 분당 허용 횟수 (테스트용 기본값)
    private static final int MAXIMUM_REQUEST_COUNT_PER_WINDOW = 5;
    private static final long WINDOW_MILLISECONDS = 60_000;
    // 해시 보관 시간 (10분)
    private static final long RETENTION_MILLISECONDS = 600_000;

    private final Map<String, Deque<Long>> requestTimesByAddressHash = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int maximumRequestCountPerWindow;

    // 분당 5회를 그대로 쓰는 하위 제한(관리자 로그인)
    protected RequestRateLimiter() {
        this(Clock.systemUTC());
    }

    @Autowired
    public RequestRateLimiter(@Value("${seoulit.rate-limit.analysis-per-minute:20}") int maximumRequestCountPerWindow) {
        this(Clock.systemUTC(), maximumRequestCountPerWindow);
    }

    RequestRateLimiter(Clock clock) {
        this(clock, MAXIMUM_REQUEST_COUNT_PER_WINDOW);
    }

    protected RequestRateLimiter(Clock clock, int maximumRequestCountPerWindow) {
        this.clock = clock;
        this.maximumRequestCountPerWindow = maximumRequestCountPerWindow;
    }

    /**
     * 요청 1건 허용 검사: 주소 확인 > 해시 > 횟수 검사, 초과 시 RATE_LIMITED
     */
    public void checkRequestAllowed(HttpServletRequest request) {
        if (!tryAcquire(ClientKeyResolver.resolveClientAddress(request))) {
            throw new SeoulitException(ErrorCode.RATE_LIMITED);
        }
    }

    /**
     * 주소 1건 기록 시도: 창 안 횟수가 한도 미만이면 기록하고 true
     */
    public boolean tryAcquire(String clientAddress) {
        long nowMilliseconds = clock.millis();
        removeExpiredEntries(nowMilliseconds);
        Deque<Long> requestTimes =
                requestTimesByAddressHash.computeIfAbsent(ClientKeyResolver.hash(clientAddress), key -> new ArrayDeque<>());
        synchronized (requestTimes) {
            long recentRequestCount = requestTimes.stream()
                    .filter(requestTime -> nowMilliseconds - requestTime < WINDOW_MILLISECONDS)
                    .count();
            if (recentRequestCount >= maximumRequestCountPerWindow) {
                return false;
            }
            requestTimes.addLast(nowMilliseconds);
            return true;
        }
    }

    int countTrackedAddresses() {
        return requestTimesByAddressHash.size();
    }

    // 보관 시간 지난 기록 삭제, 빈 해시는 항목째 제거
    private void removeExpiredEntries(long nowMilliseconds) {
        requestTimesByAddressHash.entrySet().removeIf(entry -> {
            Deque<Long> requestTimes = entry.getValue();
            synchronized (requestTimes) {
                requestTimes.removeIf(requestTime -> nowMilliseconds - requestTime >= RETENTION_MILLISECONDS);
                return requestTimes.isEmpty();
            }
        });
    }
}
