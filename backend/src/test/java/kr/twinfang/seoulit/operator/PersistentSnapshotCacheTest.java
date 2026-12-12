package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Queue;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicInteger;
import kr.twinfang.seoulit.operator.OperatorResponses.ContentInsights;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import org.junit.jupiter.api.Test;

/**
 * 저장본 캐시: 첫 계산 후 저장본 즉시 반환, 뒤 갱신(5분 간격), 재시작 후 DB 저장본 반환, 불완전한 응답은 저장하지 않음
 */
class PersistentSnapshotCacheTest {

    private static final String KEY = "todos";

    // DB 대신 맵에 저장하는 저장소 (서버를 다시 켜도 남는 것을 흉내)
    private final Map<String, OperatorSnapshotEntry> savedEntries = new HashMap<>();
    private final OperatorSnapshotRepository repository = createFakeRepository();
    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
    // 뒤 갱신을 바로 실행하지 않고 쌓아 두었다가 테스트가 직접 실행
    private final Queue<Runnable> pendingRefreshes = new ArrayDeque<>();
    private final Executor queueExecutor = pendingRefreshes::add;
    private final MutableClock clock = new MutableClock();
    private final AtomicInteger loadCount = new AtomicInteger();

    @Test
    void returnsSavedValueWithoutWaitingAndRefreshesInBackground() {
        PersistentSnapshotCache cache = createCache();

        TodoResponse first = cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        assertThat(first.totalVideoCount()).isEqualTo(1);

        // 두 번째 요청은 저장본을 바로 받고, 계산은 뒤에서 1회
        TodoResponse second = cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        assertThat(second.totalVideoCount()).isEqualTo(1);
        assertThat(loadCount).hasValue(1);
        runPendingRefreshes();
        assertThat(loadCount).hasValue(2);

        // 갱신된 값은 다음 요청부터 보임
        TodoResponse third = cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        assertThat(third.totalVideoCount()).isEqualTo(2);
    }

    @Test
    void doesNotStartAnotherRefreshWithinFiveMinutes() {
        PersistentSnapshotCache cache = createCache();
        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());

        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        runPendingRefreshes();
        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        assertThat(pendingRefreshes).isEmpty();

        clock.advanceMinutes(6);
        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        assertThat(pendingRefreshes).hasSize(1);
    }

    @Test
    void returnsDatabaseValueRightAfterRestart() {
        createCache().get(KEY, TodoResponse.class, () -> createTodos(7), isAvailable());

        // 새 인스턴스 = 서버 재시작: 계산을 기다리지 않고 DB 저장본을 받음
        PersistentSnapshotCache restarted = createCache();
        TodoResponse response = restarted.get(KEY, TodoResponse.class, () -> {
            throw new IllegalStateException("must not wait for loading");
        }, isAvailable());

        assertThat(response.totalVideoCount()).isEqualTo(7);
        assertThat(response.periodStart()).isEqualTo(LocalDate.of(2026, 9, 12));
        assertThat(pendingRefreshes).hasSize(1);
    }

    @Test
    void doesNotOverwriteGoodValueWithIncompleteOne() {
        PersistentSnapshotCache cache = createCache();
        cache.get(KEY, TodoResponse.class, () -> createTodos(5), isAvailable());

        cache.get(KEY, TodoResponse.class, () -> createIncompleteTodos(), isAvailable());
        runPendingRefreshes();

        TodoResponse response = cache.get(KEY, TodoResponse.class, () -> createIncompleteTodos(), isAvailable());
        assertThat(response.totalVideoCount()).isEqualTo(5);
    }

    @Test
    void keepsSeparateValuesPerKey() {
        PersistentSnapshotCache cache = createCache();
        cache.get("todos:4w", TodoResponse.class, () -> createTodos(4), isAvailable());
        cache.get("todos:3m", TodoResponse.class, () -> createTodos(12), isAvailable());

        assertThat(cache.get("todos:4w", TodoResponse.class, () -> createTodos(0), isAvailable()).totalVideoCount())
                .isEqualTo(4);
        assertThat(cache.get("todos:3m", TodoResponse.class, () -> createTodos(0), isAvailable()).totalVideoCount())
                .isEqualTo(12);
    }

    @Test
    void computesEveryTimeWhenDisabled() {
        PersistentSnapshotCache cache = new PersistentSnapshotCache(repository, objectMapper, clock, queueExecutor, false);

        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());
        cache.get(KEY, TodoResponse.class, () -> createTodos(loadCount.incrementAndGet()), isAvailable());

        assertThat(loadCount).hasValue(2);
        assertThat(savedEntries).isEmpty();
    }

    private java.util.function.Predicate<TodoResponse> isAvailable() {
        return TodoResponse::isVisitSeoulCheckAvailable;
    }

    private PersistentSnapshotCache createCache() {
        return new PersistentSnapshotCache(repository, objectMapper, clock, queueExecutor, true);
    }

    private void runPendingRefreshes() {
        while (!pendingRefreshes.isEmpty()) {
            pendingRefreshes.poll().run();
        }
    }

    private TodoResponse createTodos(long totalVideoCount) {
        return new TodoResponse(LocalDate.of(2026, 9, 12), LocalDate.of(2026, 12, 12), totalVideoCount, true, 0,
                List.of(), List.of(), List.of(), List.of(), ContentInsights.empty());
    }

    private TodoResponse createIncompleteTodos() {
        return new TodoResponse(LocalDate.of(2026, 9, 12), LocalDate.of(2026, 12, 12), 99, false, 0,
                List.of(), List.of(), List.of(), List.of(), ContentInsights.empty());
    }

    private OperatorSnapshotRepository createFakeRepository() {
        OperatorSnapshotRepository fake = mock(OperatorSnapshotRepository.class);
        when(fake.findById(anyString())).thenAnswer(call -> Optional.ofNullable(savedEntries.get(call.getArgument(0, String.class))));
        when(fake.save(any(OperatorSnapshotEntry.class))).thenAnswer(call -> {
            OperatorSnapshotEntry entry = call.getArgument(0, OperatorSnapshotEntry.class);
            savedEntries.put(entry.getSnapshotKey(), entry);
            return entry;
        });
        return fake;
    }

    // 시각을 직접 움직이는 시계
    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-12-12T00:00:00Z");

        void advanceMinutes(long minutes) {
            now = now.plusSeconds(minutes * 60);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
