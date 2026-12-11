package kr.twinfang.seoulit.officialinfo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class OfficialInfoCacheTest {

    private static final Instant START = Instant.parse("2026-12-11T00:00:00Z");
    private static final OfficialInfoResponse RESPONSE = new OfficialInfoResponse("notFound", null);

    private final Clock clock = mock(Clock.class);

    @Test
    void keepsEntryForOneHour() {
        when(clock.instant()).thenReturn(START);
        OfficialInfoCache cache = new OfficialInfoCache(clock);
        cache.save("tour-1", "en", RESPONSE);

        when(clock.instant()).thenReturn(START.plus(Duration.ofMinutes(59)));
        assertThat(cache.find("tour-1", "en")).contains(RESPONSE);

        when(clock.instant()).thenReturn(START.plus(Duration.ofHours(1)));
        assertThat(cache.find("tour-1", "en")).isEmpty();
    }

    // 501번째가 들어오면 가장 오래 안 쓴 것을 버림
    @Test
    void holdsAtMostFiveHundredEntries() {
        when(clock.instant()).thenReturn(START);
        OfficialInfoCache cache = new OfficialInfoCache(clock);
        for (int number = 1; number <= 500; number++) {
            cache.save("tour-" + number, "en", RESPONSE);
        }
        cache.find("tour-1", "en");

        cache.save("tour-501", "en", RESPONSE);

        assertThat(cache.find("tour-1", "en")).isPresent();
        assertThat(cache.find("tour-2", "en")).isEmpty();
        assertThat(cache.find("tour-501", "en")).isPresent();
    }
}
