package kr.twinfang.seoulit.matching;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.rag.PlaceVectorSearchService;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.rag.VectorSearchHit;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * S3 공식 데이터 검색(하이브리드): 벡터 검색 상위 8건 + 키워드 검색(표기를 바꿔 최대 4회) > 합쳐 상위 5건
 * 색인이 비었거나 임베딩 서버가 실패하면 키워드 검색만으로 진행 (KEYWORD_ONLY), 장소별 병렬 실행
 */
@Service
public class PlaceSearchService {

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final SearchAttemptPlanner searchAttemptPlanner;
    private final CandidateRanker candidateRanker;
    private final HybridCandidateRanker hybridCandidateRanker;
    private final PlaceVectorSearchService placeVectorSearchService;
    private final ExecutorService placeCallExecutor;

    public PlaceSearchService(
            VisitSeoulMcpClient visitSeoulMcpClient,
            SearchAttemptPlanner searchAttemptPlanner,
            CandidateRanker candidateRanker,
            HybridCandidateRanker hybridCandidateRanker,
            PlaceVectorSearchService placeVectorSearchService,
            @Qualifier(ExecutorConfig.PLACE_CALL_EXECUTOR) ExecutorService placeCallExecutor) {
        this.visitSeoulMcpClient = visitSeoulMcpClient;
        this.searchAttemptPlanner = searchAttemptPlanner;
        this.candidateRanker = candidateRanker;
        this.hybridCandidateRanker = hybridCandidateRanker;
        this.placeVectorSearchService = placeVectorSearchService;
        this.placeCallExecutor = placeCallExecutor;
    }

    /**
     * 장소 목록 > 장소별 후보 목록 (입력과 같은 순서, 후보 없으면 빈 목록)과 검색 방식
     */
    public PlaceSearchResult searchCandidates(List<ExtractedPlace> extractedPlaces, CallTrace callTrace) {
        // 키워드 검색(장소별 병렬)과 벡터 검색(질의 묶음 1회)을 함께 진행
        List<CompletableFuture<List<OfficialCandidate>>> keywordSearchFutures = extractedPlaces.stream()
                .map(extractedPlace -> CompletableFuture.supplyAsync(
                        () -> searchKeywordCandidates(extractedPlace, callTrace), placeCallExecutor))
                .toList();
        Optional<List<List<VectorSearchHit>>> vectorHitsByPlaceIndex = placeVectorSearchService.searchByQueries(
                extractedPlaces.stream().map(PlaceSearchService::buildVectorQuery).toList(), callTrace);
        List<List<MatchCandidate>> candidatesByPlaceIndex = IntStream.range(0, extractedPlaces.size())
                .mapToObj(placeIndex -> hybridCandidateRanker.rankCandidates(
                        extractedPlaces.get(placeIndex),
                        keywordSearchFutures.get(placeIndex).join(),
                        vectorHitsByPlaceIndex.map(hitsByPlaceIndex -> hitsByPlaceIndex.get(placeIndex))
                                .orElse(List.of())))
                .toList();
        return new PlaceSearchResult(
                candidatesByPlaceIndex,
                vectorHitsByPlaceIndex.isPresent() ? RetrievalMode.HYBRID : RetrievalMode.KEYWORD_ONLY);
    }

    /**
     * 장소를 하나도 찾지 못해 검색을 건너뛴 분석의 검색 방식 (RAG 사용 가능 여부 기준)
     */
    public RetrievalMode findDefaultRetrievalMode() {
        return placeVectorSearchService.isEnabled() ? RetrievalMode.HYBRID : RetrievalMode.KEYWORD_ONLY;
    }

    /**
     * 벡터 질의 문장: {name_ko} {name_en} {area_hint} {category} {evidence} (이름 2개가 모두 비면 원문 표기)
     */
    static String buildVectorQuery(ExtractedPlace extractedPlace) {
        boolean hasNoLocalizedName = isBlank(extractedPlace.nameKo()) && isBlank(extractedPlace.nameEn());
        return Stream.of(
                        hasNoLocalizedName ? extractedPlace.nameOriginal() : extractedPlace.nameKo(),
                        extractedPlace.nameEn(),
                        extractedPlace.areaHint(),
                        extractedPlace.category().toCategoryGroup(),
                        extractedPlace.evidence())
                .filter(queryPart -> !isBlank(queryPart))
                .reduce((leftPart, rightPart) -> leftPart + " " + rightPart)
                .orElse("");
    }

    // 이름이 닮은 후보가 나오면 재검색을 멈춤 (검색 실패는 빈 목록)
    private List<OfficialCandidate> searchKeywordCandidates(ExtractedPlace extractedPlace, CallTrace callTrace) {
        List<OfficialCandidate> collectedCandidates = new ArrayList<>();
        for (SearchAttempt searchAttempt : searchAttemptPlanner.planAttempts(extractedPlace)) {
            collectedCandidates.addAll(visitSeoulMcpClient.searchContents(
                    searchAttempt.categoryGroup(),
                    searchAttempt.keyword(),
                    searchAttempt.region(),
                    searchAttempt.language(),
                    callTrace));
            if (candidateRanker.hasStrongCandidate(extractedPlace, collectedCandidates)) {
                break;
            }
        }
        return collectedCandidates;
    }

    private static boolean isBlank(String text) {
        return text == null || text.isBlank();
    }
}
