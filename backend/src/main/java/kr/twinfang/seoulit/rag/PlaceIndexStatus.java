package kr.twinfang.seoulit.rag;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * 색인 상태 응답 (DEV-SPEC 11.2)
 * expectedCount: 재단 MCP에서 내려받은 건수(작업 전이면 색인 건수와 같음), indexedCountsByLanguage: 언어 > 분류 > 건수
 */
public record PlaceIndexStatus(
        boolean isEnabled,
        boolean isRunning,
        long indexedCount,
        long expectedCount,
        OffsetDateTime lastIndexedAt,
        String embeddingModel,
        int vectorDimensions,
        String lastErrorMessage,
        Map<String, Map<String, Long>> indexedCountsByLanguage) {
}
