package kr.twinfang.seoulit.operator;

import java.util.function.Predicate;
import java.util.function.Supplier;
import kr.twinfang.seoulit.common.SingleFlight;
import java.util.function.UnaryOperator;

/**
 * 오래 걸리는 운영자 응답 캐시: 저장본이 있으면 바로 반환하고 뒤에서 갱신 (stale-while-revalidate)
 * 키마다 따로 보관하므로 기간 필터가 있으면 키에 기간을 넣음
 */
public interface SnapshotCache {

    /**
     * 응답 조회: 저장본 있음 > 즉시 반환 + 뒤 갱신 / 없음 > 계산해서 반환
     * isWorthKeeping 이 거짓이면(데이터 서버 장애 등 불완전한 응답) 저장하지 않아 좋은 저장본을 덮지 않음
     */
    <Value> Value get(String key, Class<Value> valueType, Supplier<Value> loader, Predicate<Value> isWorthKeeping);

    /**
     * 저장 없이 매번 계산 (같은 키의 동시 요청만 1회로 합침): 단위 테스트용
     */
    static SnapshotCache noCache() {
        SingleFlight<Object> singleFlight = new SingleFlight<>();
        return new SnapshotCache() {
            @Override
            public <Value> Value get(
                    String key, Class<Value> valueType, Supplier<Value> loader, Predicate<Value> isWorthKeeping) {
                return valueType.cast(singleFlight.run(key, loader::get, UnaryOperator.identity()));
            }
        };
    }
}
