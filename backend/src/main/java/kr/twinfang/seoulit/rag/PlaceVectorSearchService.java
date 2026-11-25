package kr.twinfang.seoulit.rag;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import kr.twinfang.seoulit.calllog.CallRecord;
import kr.twinfang.seoulit.calllog.CallTarget;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.calllog.FallbackKind;
import kr.twinfang.seoulit.calllog.PipelineStep;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.visitseoul.ContentIdParser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

/**
 * S3 벡터 검색: 질의 묶음 임베딩 1회 > 질의마다 가까운 색인 행 상위 8건(같은 장소의 언어판은 1건)
 * 색인이 비었거나 임베딩 서버·pgvector가 실패하면 빈 값 > 키워드 검색만으로 진행
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PlaceVectorSearchService {

    public static final int MAXIMUM_VECTOR_HIT_COUNT = 8;
    // 언어판 중복 제거 전 조회 건수 (ko·en 2판 기준 2배)
    private static final int FETCH_ROW_COUNT = MAXIMUM_VECTOR_HIT_COUNT * 2;
    private static final String OPERATION_EMBED_QUERY = "embed_query";
    private static final String OPERATION_VECTOR_SEARCH = "vector_search";
    // 색인 건수 확인 주기
    private static final Duration INDEX_COUNT_CACHE_DURATION = Duration.ofSeconds(30);

    private final EmbeddingClient embeddingClient;
    private final PlaceIndexRepository placeIndexRepository;
    private final VectorDatabaseInitializer vectorDatabaseInitializer;
    private volatile long cachedIndexedCount;
    private volatile Instant indexedCountCachedAt = Instant.EPOCH;

    /**
     * 설정상 RAG를 쓸 수 있는지 (임베딩 서버 설정 + 벡터 테이블 준비)
     */
    public boolean isEnabled() {
        return embeddingClient.isConfigured() && vectorDatabaseInitializer.isVectorDatabaseReady();
    }

    /**
     * 질의 문장 목록 > 질의별 벡터 검색 결과 (입력과 같은 순서)
     * 빈 값: RAG 꺼짐·색인 0건(기록 없음), 임베딩·pgvector 실패(대체 동작 기록)
     */
    public Optional<List<List<VectorSearchHit>>> searchByQueries(List<String> queryTexts, CallTrace callTrace) {
        if (!isEnabled() || queryTexts.isEmpty()) {
            return Optional.empty();
        }
        try {
            if (findIndexedCount() == 0) {
                return Optional.empty();
            }
            List<float[]> queryEmbeddings = embedQueries(queryTexts, callTrace);
            Stopwatch stopwatch = Stopwatch.start();
            List<List<VectorSearchHit>> hitsByQueryIndex = new ArrayList<>();
            for (float[] queryEmbedding : queryEmbeddings) {
                hitsByQueryIndex.add(keepOneHitPerPlace(
                        placeIndexRepository.searchNearest(queryEmbedding, FETCH_ROW_COUNT)));
            }
            callTrace.add(CallRecord.createSucceeded(
                    PipelineStep.S3, CallTarget.EMBEDDING, OPERATION_VECTOR_SEARCH,
                    stopwatch.measureElapsedMilliseconds(),
                    hitsByQueryIndex.stream().mapToInt(List::size).sum()));
            return Optional.of(hitsByQueryIndex);
        } catch (EmbeddingException | DataAccessException exception) {
            String reason = exception instanceof EmbeddingException
                    ? exception.getMessage()
                    : "vector query failed: " + exception.getClass().getSimpleName();
            callTrace.add(CallRecord.createFallback(PipelineStep.S3, FallbackKind.KEYWORD_ONLY_RETRIEVAL, reason));
            log.warn("[fallback] keyword-only retrieval : {}", reason);
            return Optional.empty();
        }
    }

    private List<float[]> embedQueries(List<String> queryTexts, CallTrace callTrace) {
        Stopwatch stopwatch = Stopwatch.start();
        try {
            List<float[]> queryEmbeddings = embeddingClient.embedQueries(queryTexts);
            callTrace.add(CallRecord.createSucceeded(
                    PipelineStep.S3, CallTarget.EMBEDDING, OPERATION_EMBED_QUERY,
                    stopwatch.measureElapsedMilliseconds(), queryEmbeddings.size()));
            return queryEmbeddings;
        } catch (EmbeddingException exception) {
            callTrace.add(CallRecord.createFailed(
                    PipelineStep.S3, CallTarget.EMBEDDING, OPERATION_EMBED_QUERY,
                    stopwatch.measureElapsedMilliseconds(), exception.getMessage()));
            throw exception;
        }
    }

    // 같은 장소(base_id)의 언어판 중 유사도가 높은 1건만, 상위 8건
    static List<VectorSearchHit> keepOneHitPerPlace(List<VectorSearchHit> hitsOrderedBySimilarity) {
        Map<String, VectorSearchHit> hitByBaseId = new LinkedHashMap<>();
        hitsOrderedBySimilarity.forEach(hit ->
                hitByBaseId.putIfAbsent(ContentIdParser.toBaseId(hit.candidate().contentId()), hit));
        return hitByBaseId.values().stream().limit(MAXIMUM_VECTOR_HIT_COUNT).toList();
    }

    private long findIndexedCount() {
        if (indexedCountCachedAt.plus(INDEX_COUNT_CACHE_DURATION).isBefore(Instant.now())) {
            cachedIndexedCount = placeIndexRepository.countAll();
            indexedCountCachedAt = Instant.now();
        }
        return cachedIndexedCount;
    }
}
