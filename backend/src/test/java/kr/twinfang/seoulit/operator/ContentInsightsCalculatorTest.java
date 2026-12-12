package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.ContentInsights;
import kr.twinfang.seoulit.operator.OperatorResponses.RatioSlice;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoLists;
import org.junit.jupiter.api.Test;

/**
 * 콘텐츠 분석 계산: 장소별 영상 조회수, 영상 언어 비율, 장소 상태 비율
 */
class ContentInsightsCalculatorTest {

    private final ContentInsightsCalculator calculator = new ContentInsightsCalculator();

    @Test
    void sumsActualVideoViewsPerPlace() {
        // 영상 1(조회 1000)에 장소 A·B, 영상 2(조회 600)에 장소 A만
        OperatorPlace placeA = place("a", List.of(video(1, 1000L, "ko"), video(2, 600L, "ja")));
        OperatorPlace placeB = place("b", List.of(video(1, 1000L, "ko")));

        ContentInsights insights = calculate(List.of(placeA, placeB), Map.of());

        assertThat(insights.topViewedPlaces()).extracting("placeKey").containsExactly("a", "b");
        assertThat(insights.topViewedPlaces().get(0).viewShare()).isEqualTo(1600); // 1000 + 600
        assertThat(insights.topViewedPlaces().get(0).languageCount()).isEqualTo(2);
        assertThat(insights.topViewedPlaces().get(0).videoCount()).isEqualTo(2);
        assertThat(insights.topViewedPlaces().get(1).viewShare()).isEqualTo(1000);
    }

    @Test
    void groupsPlacesThatAppearOnlyInTheSameVideo() {
        List<OperatorVideo> sameVideo = List.of(video(1, 639332L, "ja"));

        ContentInsights insights =
                calculate(List.of(place("a", sameVideo), place("b", sameVideo), place("c", sameVideo)), Map.of());

        assertThat(insights.topViewedPlaces()).hasSize(1);
        assertThat(insights.topViewedPlaces().get(0).displayName()).isEqualTo("a 외 2곳");
        assertThat(insights.topViewedPlaces().get(0).viewShare()).isEqualTo(639332);
    }

    @Test
    void skipsPlacesWithoutKnownViews() {
        OperatorPlace unknownViews = place("unknown", List.of(video(1, null, "ko")));

        ContentInsights insights = calculate(List.of(unknownViews), Map.of());

        assertThat(insights.topViewedPlaces()).extracting("placeKey").doesNotContain("unknown");
    }

    @Test
    void countsEachVideoOnceInLanguageRatiosAndGroupsChineseVariants() {
        // 같은 영상 1이 두 장소에 나와도 한 번만, zh-CN·zh-TW 는 zh 로 묶고 언어 미상은 기타
        OperatorPlace placeA = place("a", List.of(video(1, 10L, "zh-CN"), video(2, 10L, "en")));
        OperatorPlace placeB = place("b", List.of(video(1, 10L, "zh-CN"), video(3, 10L, "zh-TW"), video(4, 10L, null)));

        List<RatioSlice> ratios = calculate(List.of(placeA, placeB), Map.of()).languageRatios();

        assertThat(ratios).extracting("code").containsExactly("zh", "en", "other");
        assertThat(ratios).extracting("count").containsExactly(2, 1, 1);
        assertThat(ratios.get(0).ratio()).isCloseTo(0.5, within(1e-9));
        assertThat(ratios.stream().mapToDouble(RatioSlice::ratio).sum()).isCloseTo(1.0, within(1e-9));
    }

    @Test
    void ratesPlaceStatusesFromListsAndChecks() {
        OperatorPlace found = place("found", List.of(video(1, 10L, "ko")));
        OperatorPlace translate = place("translate", List.of(video(2, 10L, "ko")));
        OperatorPlace notRegistered = place("notRegistered", List.of(video(3, 10L, "ko")));
        OperatorPlace unchecked = place("unchecked", List.of(video(4, 10L, "ko")));
        Map<String, VisitSeoulCheck> checks = Map.of(
                "found", new VisitSeoulCheck(true, null, List.of(), null, false),
                "translate", new VisitSeoulCheck(true, null, List.of("ja"), null, false));
        TodoLists lists = new TodoLists(
                List.of(item("notRegistered")), List.of(), List.of(item("translate")), List.of(), 0);

        ContentInsights insights = calculator.calculate(
                List.of(found, translate, notRegistered, unchecked), lists, Optional.of(checks), Set.of());

        assertThat(insights.placeStatusRatios()).extracting("code")
                .containsExactly("CONFIRMED", "NEEDS_TRANSLATION", "NOT_REGISTERED");
        assertThat(insights.placeStatusRatios()).extracting("count").containsExactly(1, 1, 1);
    }

    @Test
    void returnsEmptyResultsWithoutPlaces() {
        ContentInsights insights = calculate(List.of(), Map.of());

        assertThat(insights.topViewedPlaces()).isEmpty();
        assertThat(insights.languageRatios()).isEmpty();
        assertThat(insights.placeStatusRatios()).isEmpty();
    }

    private ContentInsights calculate(List<OperatorPlace> places, Map<String, VisitSeoulCheck> checks) {
        TodoLists emptyLists = new TodoLists(List.of(), List.of(), List.of(), List.of(), 0);
        return calculator.calculate(places, emptyLists, Optional.of(checks), Set.of());
    }

    private OperatorPlace place(String placeKey, List<OperatorVideo> videos) {
        return new OperatorPlace(
                placeKey, placeKey, List.of(placeKey), null, null, null, "", null, 0L, videos.size(), Map.of(),
                videos.stream().map(OperatorVideo::videoId).collect(java.util.stream.Collectors.toSet()), videos);
    }

    private OperatorVideo video(long videoId, Long viewCount, String language) {
        return new OperatorVideo(videoId, "title", "https://example.org", "channel", viewCount, language,
                LocalDate.of(2026, 12, 1), "");
    }

    private TodoItem item(String placeKey) {
        return new TodoItem(
                placeKey, placeKey, List.of(placeKey), null, null, 0, 1, Map.of(), "", List.of(), null, null, false,
                List.of());
    }
}
