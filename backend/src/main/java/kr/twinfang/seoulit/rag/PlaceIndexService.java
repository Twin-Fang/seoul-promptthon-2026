package kr.twinfang.seoulit.rag;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.LogTextSanitizer;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.Stopwatch;
import kr.twinfang.seoulit.config.SeoulitExpansionProperties;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

/**
 * RAG 색인 만들기(백그라운드): 언어 2개 × 분류 5개 전 쪽 내려받기 > 이미 색인된 ID 제외 > 묶음 임베딩 > 저장
 * 이어 하기 가능 (색인된 content_id는 건너뜀), 한 번에 하나만 실행
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PlaceIndexService {

    // 색인 언어 2개 (ko 먼저)
    private static final List<String> INDEX_LANGUAGES = List.of(VisitSeoulLanguages.KOREAN, VisitSeoulLanguages.ENGLISH);
    // 분류 5개 (대조에 많이 쓰이는 순)
    private static final List<String> INDEX_CATEGORY_GROUPS =
            List.of("attraction", "restaurant", "shopping", "festival", "accommodation");
    // 재단 MCP 쪽당 건수, 동시 호출 수 (재단 서버 배려)
    private static final int MCP_PAGE_SIZE = 20;
    private static final int MCP_CONCURRENT_CALL_COUNT = 4;
    // 쪽 번호 상한 (끝을 못 찾는 경우의 안전장치)
    private static final int MAXIMUM_PAGE_NUMBER = 400;
    // 임베딩 묶음 실패 시 재시도 포함 시도 횟수
    private static final int EMBEDDING_ATTEMPT_COUNT = 2;
    private static final String INDEX_TEXT_DELIMITER = " | ";
    private static final String JOB_THREAD_NAME = "place-index-builder";

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final EmbeddingClient embeddingClient;
    private final PlaceIndexRepository placeIndexRepository;
    private final PlaceVectorSearchService placeVectorSearchService;
    private final SeoulitExpansionProperties expansionProperties;
    private final AtomicBoolean isRunning = new AtomicBoolean(false);
    private final AtomicLong downloadedCount = new AtomicLong();
    private volatile String lastErrorMessage;

    /**
     * 색인 작업 시작 (RAG가 꺼졌거나 이미 도는 중이면 false)
     */
    public boolean startRebuild(boolean isFullRebuild) {
        if (!placeVectorSearchService.isEnabled() || !isRunning.compareAndSet(false, true)) {
            return false;
        }
        Thread jobThread = new Thread(() -> runRebuild(isFullRebuild), JOB_THREAD_NAME);
        jobThread.setDaemon(true);
        jobThread.start();
        return true;
    }

    public PlaceIndexStatus findStatus() {
        boolean isEnabled = placeVectorSearchService.isEnabled();
        long indexedCount = isEnabled ? placeIndexRepository.countAll() : 0;
        return new PlaceIndexStatus(
                isEnabled,
                isRunning.get(),
                indexedCount,
                Math.max(downloadedCount.get(), indexedCount),
                isEnabled ? SeoulTime.toOffsetDateTime(placeIndexRepository.findLastIndexedAt()) : null,
                embeddingClient.findModelName(),
                EmbeddingClient.VECTOR_DIMENSIONS,
                lastErrorMessage,
                isEnabled ? placeIndexRepository.countByLanguageAndCategory() : Map.of());
    }

    /**
     * 색인 문장: {title} | {category_group} | {summary} | {address}
     */
    static String buildIndexText(OfficialCandidate candidate) {
        return String.join(INDEX_TEXT_DELIMITER,
                nullToEmpty(candidate.title()), nullToEmpty(candidate.categoryGroup()),
                nullToEmpty(candidate.summary()), nullToEmpty(candidate.address()));
    }

    private void runRebuild(boolean isFullRebuild) {
        Stopwatch stopwatch = Stopwatch.start();
        downloadedCount.set(0);
        lastErrorMessage = null;
        AtomicLong embeddedCount = new AtomicLong();
        ExecutorService pageExecutor = Executors.newFixedThreadPool(MCP_CONCURRENT_CALL_COUNT);
        ExecutorService embeddingExecutor =
                Executors.newFixedThreadPool(expansionProperties.embedding().concurrentRequestCount());
        try {
            if (isFullRebuild) {
                placeIndexRepository.deleteAll();
            }
            Set<String> indexedContentIds = placeIndexRepository.findAllContentIds();
            for (String language : INDEX_LANGUAGES) {
                for (String categoryGroup : INDEX_CATEGORY_GROUPS) {
                    indexCategory(language, categoryGroup, indexedContentIds, embeddedCount, pageExecutor,
                            embeddingExecutor);
                }
            }
        } catch (RuntimeException exception) {
            rememberError("index job stopped: " + exception.getClass().getSimpleName());
        } finally {
            // 실행기 정리, 실행 표시 해제 (성공·실패 공통)
            pageExecutor.shutdown();
            embeddingExecutor.shutdown();
            isRunning.set(false);
            log.info("[place index] finished : downloaded={} embedded={} total={} {}ms error={}",
                    downloadedCount.get(), embeddedCount.get(), placeIndexRepository.countAll(),
                    stopwatch.measureElapsedMilliseconds(), LogTextSanitizer.sanitize(lastErrorMessage));
        }
    }

    // 분류 1개: 전 쪽 내려받기 > 새 행만 묶음 임베딩·저장
    private void indexCategory(
            String language, String categoryGroup, Set<String> indexedContentIds, AtomicLong embeddedCount,
            ExecutorService pageExecutor, ExecutorService embeddingExecutor) {
        Stopwatch stopwatch = Stopwatch.start();
        List<OfficialCandidate> downloadedCandidates = downloadAllPages(language, categoryGroup, pageExecutor);
        downloadedCount.addAndGet(downloadedCandidates.size());
        List<OfficialCandidate> newCandidates = downloadedCandidates.stream()
                .filter(candidate -> candidate.contentId() != null && !candidate.contentId().isBlank())
                .filter(candidate -> indexedContentIds.add(candidate.contentId()))
                .toList();
        int batchSize = expansionProperties.embedding().batchSize();
        List<CompletableFuture<Integer>> batchFutures = IntStream
                .range(0, (newCandidates.size() + batchSize - 1) / batchSize)
                .mapToObj(batchIndex -> newCandidates.subList(
                        batchIndex * batchSize, Math.min(newCandidates.size(), (batchIndex + 1) * batchSize)))
                .map(batch -> CompletableFuture.supplyAsync(() -> embedAndStore(batch), embeddingExecutor))
                .toList();
        int storedCount = batchFutures.stream().mapToInt(CompletableFuture::join).sum();
        embeddedCount.addAndGet(storedCount);
        log.info("[place index] indexed : language={} category={} downloaded={} new={} stored={} {}ms",
                language, categoryGroup, downloadedCandidates.size(), newCandidates.size(), storedCount,
                stopwatch.measureElapsedMilliseconds());
    }

    // 4쪽씩 동시에 받고, 20건 미만인 쪽이 나오면 끝
    private List<OfficialCandidate> downloadAllPages(String language, String categoryGroup, ExecutorService pageExecutor) {
        // 색인용 호출은 엔진 호출 기록에 넣지 않음
        CallTrace discardedCallTrace = new CallTrace();
        List<OfficialCandidate> downloadedCandidates = new ArrayList<>();
        for (int firstPageNumber = 1; firstPageNumber <= MAXIMUM_PAGE_NUMBER;
                firstPageNumber += MCP_CONCURRENT_CALL_COUNT) {
            List<CompletableFuture<Optional<List<OfficialCandidate>>>> pageFutures = IntStream
                    .range(firstPageNumber, firstPageNumber + MCP_CONCURRENT_CALL_COUNT)
                    .mapToObj(pageNumber -> CompletableFuture.supplyAsync(
                            () -> visitSeoulMcpClient.fetchContentPage(
                                    categoryGroup, language, pageNumber, discardedCallTrace),
                            pageExecutor))
                    .toList();
            boolean hasReachedLastPage = false;
            for (CompletableFuture<Optional<List<OfficialCandidate>>> pageFuture : pageFutures) {
                Optional<List<OfficialCandidate>> pageCandidates = pageFuture.join();
                if (pageCandidates.isEmpty()) {
                    rememberError("page download failed: " + language + " " + categoryGroup);
                    continue;
                }
                downloadedCandidates.addAll(pageCandidates.get());
                hasReachedLastPage = hasReachedLastPage || pageCandidates.get().size() < MCP_PAGE_SIZE;
            }
            boolean hasAllPagesFailed = pageFutures.stream().allMatch(pageFuture -> pageFuture.join().isEmpty());
            if (hasReachedLastPage || hasAllPagesFailed) {
                break;
            }
        }
        return downloadedCandidates;
    }

    // 묶음 1개 임베딩·저장 (실패 시 재시도 1회, 그래도 실패하면 0건: 다음 실행에서 이어 함)
    private int embedAndStore(List<OfficialCandidate> candidateBatch) {
        for (int attemptNumber = 1; attemptNumber <= EMBEDDING_ATTEMPT_COUNT; attemptNumber++) {
            try {
                List<float[]> embeddings = embeddingClient.embedDocuments(
                        candidateBatch.stream().map(PlaceIndexService::buildIndexText).toList());
                placeIndexRepository.upsertAll(candidateBatch, embeddings);
                return candidateBatch.size();
            } catch (EmbeddingException | DataAccessException exception) {
                log.warn("[place index] failed : batch attempt={} size={} ({})",
                        attemptNumber, candidateBatch.size(), LogTextSanitizer.sanitize(exception.getMessage()));
                rememberError("batch failed: " + exception.getClass().getSimpleName());
            }
        }
        return 0;
    }

    private void rememberError(String errorMessage) {
        lastErrorMessage = errorMessage;
    }

    private static String nullToEmpty(String text) {
        return text == null ? "" : text;
    }
}
