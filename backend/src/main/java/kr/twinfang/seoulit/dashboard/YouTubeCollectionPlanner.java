package kr.twinfang.seoulit.dashboard;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * YouTube 수집 계획(순수 계산): 검색 호출 순서 정하기, 검색 결과에서 분석할 영상 고르기
 * 검색 1회 = 할당량 100 단위라 호출 수 한도를 먼저 적용, 영상은 중복 제거 후 언어별·전체 한도까지
 */
public final class YouTubeCollectionPlanner {

    private YouTubeCollectionPlanner() {
    }

    /**
     * 검색 호출 순서: 언어를 돌아가며 검색어를 1개씩 (호출 한도 안에서 언어가 고르게 섞이게)
     * 예: en 1번째, ja 1번째, zh 1번째, en 2번째 ... 한도에 닿으면 멈춤
     */
    public static List<SearchCall> planSearchCalls(
            Map<String, List<String>> queriesByLanguage, int maximumSearchCallCount) {
        List<SearchCall> searchCalls = new ArrayList<>();
        int longestQueryCount = queriesByLanguage.values().stream().mapToInt(List::size).max().orElse(0);
        for (int queryIndex = 0; queryIndex < longestQueryCount; queryIndex++) {
            for (Map.Entry<String, List<String>> languageEntry : queriesByLanguage.entrySet()) {
                if (searchCalls.size() >= maximumSearchCallCount) {
                    return searchCalls;
                }
                if (queryIndex < languageEntry.getValue().size()) {
                    searchCalls.add(new SearchCall(languageEntry.getKey(), languageEntry.getValue().get(queryIndex)));
                }
            }
        }
        return searchCalls;
    }

    /**
     * 검색 결과 > 분석할 영상 (입력 순서 = 검색 호출 순서)
     * 같은 언어 안에서는 검색어를 돌아가며 순위대로 고름 > 중복 ID는 먼저 찾은 검색어 것 > 언어별 한도 > 전체 한도
     */
    public static List<FoundVideo> selectVideos(
            List<SearchHit> searchHits, int videoCountPerLanguage, int totalVideoCount) {
        Map<String, List<SearchHit>> hitsByLanguage = new LinkedHashMap<>();
        searchHits.forEach(searchHit ->
                hitsByLanguage.computeIfAbsent(searchHit.language(), language -> new ArrayList<>()).add(searchHit));
        Set<String> selectedVideoIds = new HashSet<>();
        List<FoundVideo> selectedVideos = new ArrayList<>();
        for (Map.Entry<String, List<SearchHit>> languageEntry : hitsByLanguage.entrySet()) {
            int languageVideoCount = 0;
            for (FoundVideo candidate : interleaveByRank(languageEntry.getValue())) {
                boolean isLanguageFull = languageVideoCount >= videoCountPerLanguage;
                boolean isTotalFull = selectedVideos.size() >= totalVideoCount;
                if (isLanguageFull || isTotalFull) {
                    break;
                }
                if (selectedVideoIds.add(candidate.videoId())) {
                    selectedVideos.add(candidate);
                    languageVideoCount++;
                }
            }
        }
        return selectedVideos;
    }

    /**
     * 고른 영상 > 검색어별 건수 (검색어 등장 순서 유지, 0건인 검색어도 포함)
     */
    public static Map<String, Integer> countVideosByQuery(List<SearchHit> searchHits, List<FoundVideo> selectedVideos) {
        Map<String, Integer> videoCountByQuery = new LinkedHashMap<>();
        searchHits.forEach(searchHit -> videoCountByQuery.putIfAbsent(searchHit.query(), 0));
        selectedVideos.forEach(foundVideo -> videoCountByQuery.merge(foundVideo.query(), 1, Integer::sum));
        return videoCountByQuery;
    }

    // 한 언어의 검색어들: 1위끼리, 2위끼리 ... 순서로 섞기
    private static List<FoundVideo> interleaveByRank(List<SearchHit> languageHits) {
        List<FoundVideo> interleavedVideos = new ArrayList<>();
        int longestResultCount = languageHits.stream().mapToInt(hit -> hit.videoIds().size()).max().orElse(0);
        for (int rankIndex = 0; rankIndex < longestResultCount; rankIndex++) {
            for (SearchHit searchHit : languageHits) {
                if (rankIndex < searchHit.videoIds().size()) {
                    interleavedVideos.add(new FoundVideo(
                            searchHit.videoIds().get(rankIndex), searchHit.language(), searchHit.query()));
                }
            }
        }
        return interleavedVideos;
    }

    /**
     * 검색 호출 1회 (language: relevanceLanguage 값)
     */
    public record SearchCall(String language, String query) {
    }

    /**
     * 검색 호출 1회의 결과 (videoIds: 조회수 순)
     */
    public record SearchHit(String language, String query, List<String> videoIds) {
    }

    /**
     * 분석 대상 영상 1건과 그 영상을 찾은 검색어
     */
    public record FoundVideo(String videoId, String language, String query) {
    }
}
