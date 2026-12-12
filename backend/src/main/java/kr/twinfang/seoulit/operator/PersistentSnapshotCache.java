package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.function.Predicate;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;
import kr.twinfang.seoulit.common.BackgroundRefresher;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.SingleFlight;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 메모리 + DB(operator_snapshot) 저장본 캐시: 메모리 > DB 순으로 찾아 즉시 반환, 뒤 갱신은 키마다 5분 간격에 1건
 * 서버를 다시 켜도 DB 저장본으로 바로 응답, 저장본이 전혀 없을 때만 계산을 기다림 (같은 키의 동시 요청은 1회)
 */
@Slf4j
@Component
public class PersistentSnapshotCache implements SnapshotCache {

    // 키마다 뒤 갱신을 다시 시작하는 최소 간격
    private static final Duration REFRESH_INTERVAL = Duration.ofMinutes(5);

    private final OperatorSnapshotRepository repository;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final Executor refreshExecutor;
    // 설정으로 끄면 저장 없이 매번 계산 (통합 테스트가 데이터를 바꿔 가며 확인할 때)
    private final boolean isEnabled;
    private final Map<String, Object> valueByKey = new ConcurrentHashMap<>();
    private final Map<String, BackgroundRefresher> refresherByKey = new ConcurrentHashMap<>();
    private final SingleFlight<Object> singleFlight = new SingleFlight<>();

    @Autowired
    public PersistentSnapshotCache(
            OperatorSnapshotRepository repository,
            ObjectMapper objectMapper,
            @Value("${seoulit.operator.snapshot-cache-enabled:true}") boolean isEnabled) {
        this(repository, objectMapper, Clock.system(SeoulTime.ZONE_ID), createRefreshExecutor(), isEnabled);
    }

    // 테스트용: 시계·갱신 실행기 교체
    PersistentSnapshotCache(
            OperatorSnapshotRepository repository,
            ObjectMapper objectMapper,
            Clock clock,
            Executor refreshExecutor,
            boolean isEnabled) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.refreshExecutor = refreshExecutor;
        this.isEnabled = isEnabled;
    }

    @Override
    public <Value> Value get(
            String key, Class<Value> valueType, Supplier<Value> loader, Predicate<Value> isWorthKeeping) {
        if (!isEnabled) {
            return valueType.cast(singleFlight.run(key, loader::get, UnaryOperator.identity()));
        }
        Object saved = findSaved(key, valueType);
        if (saved != null) {
            refresherByKey
                    .computeIfAbsent(key, ignored -> createRefresher(key))
                    .startIfDue(() -> computeAndKeep(key, loader, isWorthKeeping));
            return valueType.cast(saved);
        }
        return valueType.cast(
                singleFlight.run(key, () -> computeAndKeep(key, loader, isWorthKeeping), UnaryOperator.identity()));
    }

    // 메모리 > DB 순 (DB 에서 읽으면 메모리에 올림, 읽지 못하는 값은 없는 것으로 취급)
    private <Value> Object findSaved(String key, Class<Value> valueType) {
        Object inMemory = valueByKey.get(key);
        if (inMemory != null) {
            return inMemory;
        }
        Optional<Value> fromStorage = readFromStorage(key, valueType);
        fromStorage.ifPresent(value -> valueByKey.putIfAbsent(key, value));
        return valueByKey.get(key);
    }

    private <Value> Optional<Value> readFromStorage(String key, Class<Value> valueType) {
        try {
            return repository.findById(key).map(entry -> {
                try {
                    return objectMapper.readValue(entry.getResponseJson(), valueType);
                } catch (Exception failure) {
                    log.warn("[operator snapshot] saved value not readable : key={}", key);
                    return null;
                }
            });
        } catch (RuntimeException failure) {
            log.warn("[operator snapshot] storage read failed : {}", failure.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    // 계산 > 저장할 만한 응답이면 메모리·DB 갱신 (저장 실패가 응답을 막지 않음)
    private <Value> Value computeAndKeep(String key, Supplier<Value> loader, Predicate<Value> isWorthKeeping) {
        Value value = loader.get();
        if (value != null && isWorthKeeping.test(value)) {
            valueByKey.put(key, value);
            writeToStorage(key, value);
        }
        return value;
    }

    private void writeToStorage(String key, Object value) {
        try {
            repository.save(OperatorSnapshotEntry.create(
                    key, objectMapper.writeValueAsString(value), clock.instant()));
        } catch (Exception failure) {
            log.warn("[operator snapshot] not saved : key={} {}", key, failure.getClass().getSimpleName());
        }
    }

    private BackgroundRefresher createRefresher(String key) {
        return new BackgroundRefresher(clock, REFRESH_INTERVAL, refreshExecutor,
                failure -> log.warn("[operator snapshot] refresh failed : key={} {}", key,
                        failure.getClass().getSimpleName()));
    }

    private static Executor createRefreshExecutor() {
        return Executors.newSingleThreadExecutor(runnable -> {
            Thread thread = new Thread(runnable, "operator-snapshot-refresh");
            thread.setDaemon(true);
            return thread;
        });
    }
}
