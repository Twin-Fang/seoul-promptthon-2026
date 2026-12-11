package kr.twinfang.seoulit.officialinfo;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * 공식 정보 메모리 캐시: contentId + 언어 기준 1시간, 최대 500건 (넘으면 가장 오래 안 쓴 것부터 버림)
 */
@Component
public class OfficialInfoCache {

    private static final Duration RETENTION = Duration.ofHours(1);
    private static final int MAXIMUM_ENTRY_COUNT = 500;

    private final Clock clock;
    // 접근 순서 LinkedHashMap은 조회도 내부를 바꾸므로 모든 접근을 synchronized로
    private final Map<Key, Entry> entryByKey = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Key, Entry> eldestEntry) {
            return size() > MAXIMUM_ENTRY_COUNT;
        }
    };

    public OfficialInfoCache() {
        this(Clock.systemUTC());
    }

    OfficialInfoCache(Clock clock) {
        this.clock = clock;
    }

    synchronized Optional<OfficialInfoResponse> find(String contentId, String language) {
        Key key = new Key(contentId, language);
        Entry entry = entryByKey.get(key);
        if (entry == null) {
            return Optional.empty();
        }
        if (!clock.instant().isBefore(entry.expiresAt())) {
            entryByKey.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry.response());
    }

    synchronized void save(String contentId, String language, OfficialInfoResponse response) {
        entryByKey.put(new Key(contentId, language), new Entry(response, clock.instant().plus(RETENTION)));
    }

    private record Key(String contentId, String language) {
    }

    private record Entry(OfficialInfoResponse response, Instant expiresAt) {
    }
}
