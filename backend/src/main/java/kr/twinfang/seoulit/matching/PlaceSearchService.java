package kr.twinfang.seoulit.matching;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.stream.IntStream;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.config.ExecutorConfig;
import kr.twinfang.seoulit.extraction.ExtractedPlace;
import kr.twinfang.seoulit.rag.RetrievalMode;
import kr.twinfang.seoulit.visitseoul.LocatedPlace;
import kr.twinfang.seoulit.visitseoul.PlaceMatchAnswer;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

/**
 * S3 공식 데이터 검색: 장소별 match_place 병렬 호출 > 후보 목록과 데이터 서버가 확정한 ID
 * 이름·의미 검색과 순위는 데이터 서버가 담당
 */
@Service
public class PlaceSearchService {

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final ExecutorService placeCallExecutor;

    public PlaceSearchService(
            VisitSeoulMcpClient visitSeoulMcpClient,
            @Qualifier(ExecutorConfig.PLACE_CALL_EXECUTOR) ExecutorService placeCallExecutor) {
        this.visitSeoulMcpClient = visitSeoulMcpClient;
        this.placeCallExecutor = placeCallExecutor;
    }

    /**
     * 장소 목록 > 장소별 후보 목록 (입력과 같은 순서, 후보 없으면 빈 목록), 확정 ID
     */
    public PlaceSearchResult searchCandidates(List<ExtractedPlace> extractedPlaces, CallTrace callTrace) {
        List<CompletableFuture<PlaceMatchAnswer>> matchFutures = extractedPlaces.stream()
                .map(extractedPlace -> CompletableFuture.supplyAsync(
                        () -> visitSeoulMcpClient.matchPlace(extractedPlace, callTrace), placeCallExecutor))
                .toList();
        List<PlaceMatchAnswer> answers = matchFutures.stream().map(CompletableFuture::join).toList();
        Map<Integer, String> confirmedContentIdByPlaceIndex = new HashMap<>();
        IntStream.range(0, answers.size())
                .filter(placeIndex -> answers.get(placeIndex).confirmedContentId() != null)
                .forEach(placeIndex -> confirmedContentIdByPlaceIndex.put(
                        placeIndex, answers.get(placeIndex).confirmedContentId()));
        Map<Integer, LocatedPlace> locatedPlaceByPlaceIndex = new HashMap<>();
        IntStream.range(0, answers.size())
                .filter(placeIndex -> answers.get(placeIndex).locatedPlace() != null)
                .forEach(placeIndex -> locatedPlaceByPlaceIndex.put(
                        placeIndex, answers.get(placeIndex).locatedPlace()));
        Map<Integer, List<String>> verifiedSourcesByPlaceIndex = new HashMap<>();
        IntStream.range(0, answers.size())
                .forEach(placeIndex -> verifiedSourcesByPlaceIndex.put(
                        placeIndex, answers.get(placeIndex).verifiedSources()));
        Map<Integer, JsonNode> matchResultByPlaceIndex = new HashMap<>();
        IntStream.range(0, answers.size())
                .filter(placeIndex -> answers.get(placeIndex).matchResult() != null)
                .forEach(placeIndex -> matchResultByPlaceIndex.put(
                        placeIndex, answers.get(placeIndex).matchResult()));
        return new PlaceSearchResult(
                answers.stream().map(PlaceSearchService::toMatchCandidates).toList(),
                findDefaultRetrievalMode(),
                confirmedContentIdByPlaceIndex,
                locatedPlaceByPlaceIndex,
                verifiedSourcesByPlaceIndex,
                matchResultByPlaceIndex);
    }

    /**
     * 데이터 서버는 이름 검색과 의미 검색을 함께 수행
     */
    public RetrievalMode findDefaultRetrievalMode() {
        return RetrievalMode.HYBRID;
    }

    // 찾은 경로: 이름 > KEYWORD, 의미 > VECTOR
    private static List<MatchCandidate> toMatchCandidates(PlaceMatchAnswer answer) {
        return answer.hits().stream()
                .map(hit -> new MatchCandidate(
                        hit.candidate(), hit.isSemantic() ? CandidateSource.VECTOR : CandidateSource.KEYWORD, null))
                .toList();
    }
}
