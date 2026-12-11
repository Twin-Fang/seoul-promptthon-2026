package kr.twinfang.seoulit.operator;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import kr.twinfang.seoulit.operator.OperatorResponses.BriefingResponse;

/**
 * 브리핑 메모리 캐시: digest 해시 > 응답 (DB 저장 없음, 서버 재시작 시 사라짐)
 * 만료 시각은 항목마다 따로 지정 (성공 6시간, 실패는 짧게)
 */
class BriefingCache {

    private static final int MAXIMUM_ENTRY_COUNT = 20;

    private record Entry(BriefingResponse response, Instant expiresAt) {
    }

    private final Map<String, Entry> entryByDigestHash = new ConcurrentHashMap<>();
    private final Clock clock;

    BriefingCache(Clock clock) {
        this.clock = clock;
    }

    Optional<BriefingResponse> find(String digestHash) {
        Entry entry = entryByDigestHash.get(digestHash);
        if (entry == null || !clock.instant().isBefore(entry.expiresAt())) {
            return Optional.empty();
        }
        return Optional.of(entry.response());
    }

    void put(String digestHash, BriefingResponse response, Duration timeToLive) {
        removeExpiredEntries();
        // 한도 초과(digest 가 계속 바뀌는 경우): 전체 비우기
        if (entryByDigestHash.size() >= MAXIMUM_ENTRY_COUNT) {
            entryByDigestHash.clear();
        }
        entryByDigestHash.put(digestHash, new Entry(response, clock.instant().plus(timeToLive)));
    }

    private void removeExpiredEntries() {
        Instant now = clock.instant();
        entryByDigestHash.values().removeIf(entry -> !now.isBefore(entry.expiresAt()));
    }
}
