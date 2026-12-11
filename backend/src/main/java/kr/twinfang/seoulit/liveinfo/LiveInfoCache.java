package kr.twinfang.seoulit.liveinfo;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * 실시간 값 짧은 보관: 데이터 서버의 외부 호출 한도(버스 하루 1,000회) 절약
 */
@Component
public class LiveInfoCache {

    // 보관 시간 (도착 안내가 낡지 않는 범위)
    private static final Duration TIME_TO_LIVE = Duration.ofSeconds(60);
    private static final int MAXIMUM_ENTRY_COUNT = 500;

    private record Entry(Object value, Instant expiresAt) {
    }

    private final Map<String, Entry> entryByKey = new ConcurrentHashMap<>();
    private final Clock clock = Clock.systemUTC();

    @SuppressWarnings("unchecked")
    public <Value> Value find(String cacheKey) {
        Entry entry = entryByKey.get(cacheKey);
        return entry == null || clock.instant().isAfter(entry.expiresAt()) ? null : (Value) entry.value();
    }

    public void put(String cacheKey, Object value) {
        put(cacheKey, value, TIME_TO_LIVE);
    }

    // 보관 시간 지정 (모델이 만든 안내처럼 호출 비용이 드는 값)
    public void put(String cacheKey, Object value, Duration timeToLive) {
        // 한도 초과: 전체 비우기 (수명이 짧아 손실 작음)
        if (entryByKey.size() >= MAXIMUM_ENTRY_COUNT) {
            entryByKey.clear();
        }
        entryByKey.put(cacheKey, new Entry(value, clock.instant().plus(timeToLive)));
    }
}
