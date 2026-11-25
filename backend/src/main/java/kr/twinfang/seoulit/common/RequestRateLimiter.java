package kr.twinfang.seoulit.common;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * 요청 속도 제한: IP 해시(SHA-256)당 분당 5회, 기록은 메모리에 10분
 * IP 원문은 저장하지 않음 (해시만 보관)
 */
@Primary
@Component
public class RequestRateLimiter {

    // 분당 허용 횟수
    private static final int MAXIMUM_REQUEST_COUNT_PER_WINDOW = 5;
    private static final long WINDOW_MILLISECONDS = 60_000;
    // 해시 보관 시간 (10분)
    private static final long RETENTION_MILLISECONDS = 600_000;
    private static final String HASH_ALGORITHM = "SHA-256";
    // 프록시(Next.js rewrites)가 붙이는 원래 주소 헤더
    private static final String FORWARDED_FOR_HEADER = "X-Forwarded-For";

    private final Map<String, Deque<Long>> requestTimesByAddressHash = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int maximumRequestCountPerWindow;

    public RequestRateLimiter() {
        this(Clock.systemUTC());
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
        if (!tryAcquire(resolveClientAddress(request))) {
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
                requestTimesByAddressHash.computeIfAbsent(hashAddress(clientAddress), key -> new ArrayDeque<>());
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

    // 로컬 프록시를 거친 요청만 X-Forwarded-For 신뢰 (직접 요청의 헤더 위조 차단)
    private String resolveClientAddress(HttpServletRequest request) {
        String remoteAddress = request.getRemoteAddr();
        String forwardedFor = request.getHeader(FORWARDED_FOR_HEADER);
        if (isLoopbackAddress(remoteAddress) && forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return remoteAddress;
    }

    private boolean isLoopbackAddress(String address) {
        return "127.0.0.1".equals(address) || "0:0:0:0:0:0:0:1".equals(address) || "::1".equals(address);
    }

    private String hashAddress(String clientAddress) {
        try {
            MessageDigest messageDigest = MessageDigest.getInstance(HASH_ALGORITHM);
            return HexFormat.of().formatHex(messageDigest.digest(clientAddress.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
