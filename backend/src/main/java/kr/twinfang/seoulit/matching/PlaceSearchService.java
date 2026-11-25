package kr.twinfang.seoulit.matching;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.visitseoul.OfficialCandidate;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * S3 공식 데이터 검색: 장소마다 표기를 바꿔 최대 4회 재검색, 장소별 병렬 실행
 * 이름이 닮은 후보가 나오면 멈추고, 끝까지 없으면 모은 후보 중 상위 5건을 넘김
 */
@Service
public class PlaceSearchService {

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final SearchAttemptPlanner searchAttemptPlanner;
    private final CandidateRanker candidateRanker;
    private final ExecutorService placeCallExecutor;

    public PlaceSearchService(
            VisitSeoulMcpClient visitSeoulMcpClient,
            SearchAttemptPlanner searchAttemptPlanner,
            CandidateRanker candidateRanker,
            @Qualifier(ExecutorConfig.PLACE_CALL_EXECUTOR) ExecutorService placeCallExecutor) {
        this.visitSeoulMcpClient = visitSeoulMcpClient;
        this.searchAttemptPlanner = searchAttemptPlanner;
        this.candidateRanker = candidateRanker;
        this.placeCallExecutor = placeCallExecutor;
    }

    /**
     * 장소 목록 > 장소별 후보 목록 (입력과 같은 순서, 후보 없으면 빈 목록)
     */
    public List<List<OfficialCandidate>> searchCandidates(List<ExtractedPlace> extractedPlaces, CallTrace callTrace) {
        List<CompletableFuture<List<OfficialCandidate>>> searchFutures = extractedPlaces.stream()
                .map(extractedPlace -> CompletableFuture.supplyAsync(
                        () -> searchCandidatesForPlace(extractedPlace, callTrace), placeCallExecutor))
                .toList();
        return searchFutures.stream().map(CompletableFuture::join).toList();
    }

    private List<OfficialCandidate> searchCandidatesForPlace(ExtractedPlace extractedPlace, CallTrace callTrace) {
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
        return candidateRanker.rankCandidates(extractedPlace, collectedCandidates);
    }
}
