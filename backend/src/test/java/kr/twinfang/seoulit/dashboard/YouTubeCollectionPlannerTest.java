package kr.twinfang.seoulit.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.FoundVideo;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchCall;
import kr.twinfang.seoulit.dashboard.YouTubeCollectionPlanner.SearchHit;
import org.junit.jupiter.api.Test;

class YouTubeCollectionPlannerTest {

    @Test
    void plansSearchCallsRoundRobinAcrossLanguagesWithinCallLimit() {
        Map<String, List<String>> queriesByLanguage = new LinkedHashMap<>();
        queriesByLanguage.put("en", List.of("Seoul travel", "Seoul cafe", "Seoul food"));
        queriesByLanguage.put("ja", List.of("ソウル 旅行"));
        queriesByLanguage.put("zh", List.of("首尔 旅行", "首尔 咖啡"));

        List<SearchCall> searchCalls = YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 5);

        assertThat(searchCalls).containsExactly(
                new SearchCall("en", "Seoul travel"),
                new SearchCall("ja", "ソウル 旅行"),
                new SearchCall("zh", "首尔 旅行"),
                new SearchCall("en", "Seoul cafe"),
                new SearchCall("zh", "首尔 咖啡"));
        assertThat(YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 0)).isEmpty();
        assertThat(YouTubeCollectionPlanner.planSearchCalls(queriesByLanguage, 100)).hasSize(6);
    }

    @Test
    void removesDuplicateVideosAcrossQueriesAndLanguages() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("a", "b")),
                new SearchHit("en", "Seoul cafe", List.of("b", "c")),
                new SearchHit("ja", "ソウル 旅行", List.of("a", "d")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 10, 30);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("a", "b", "c", "d");
        // 먼저 찾은 검색어가 그 영상의 검색어
        assertThat(foundVideos).extracting(FoundVideo::query)
                .containsExactly("Seoul travel", "Seoul cafe", "Seoul cafe", "ソウル 旅行");
    }

    @Test
    void interleavesQueriesOfOneLanguageBeforeApplyingLanguageCap() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("t1", "t2", "t3")),
                new SearchHit("en", "Seoul cafe", List.of("c1", "c2", "c3")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 4, 30);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("t1", "c1", "t2", "c2");
    }

    @Test
    void appliesPerLanguageCapAndTotalCap() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("e1", "e2", "e3")),
                new SearchHit("ja", "ソウル 旅行", List.of("j1", "j2", "j3")),
                new SearchHit("zh", "首尔 旅行", List.of("z1", "z2", "z3")));

        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 2, 5);

        assertThat(foundVideos).extracting(FoundVideo::videoId).containsExactly("e1", "e2", "j1", "j2", "z1");
    }

    @Test
    void countsSelectedVideosByQueryIncludingQueriesWithNoVideo() {
        List<SearchHit> searchHits = List.of(
                new SearchHit("en", "Seoul travel", List.of("a", "b")),
                new SearchHit("en", "Seoul cafe", List.of("a")),
                new SearchHit("ja", "ソウル 旅行", List.of()));
        List<FoundVideo> foundVideos = YouTubeCollectionPlanner.selectVideos(searchHits, 10, 30);

        Map<String, Integer> videoCountByQuery = YouTubeCollectionPlanner.countVideosByQuery(searchHits, foundVideos);

        assertThat(videoCountByQuery).containsExactly(
                Map.entry("Seoul travel", 2), Map.entry("Seoul cafe", 0), Map.entry("ソウル 旅行", 0));
    }
}
