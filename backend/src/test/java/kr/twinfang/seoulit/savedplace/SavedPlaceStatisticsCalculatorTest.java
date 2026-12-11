package kr.twinfang.seoulit.savedplace;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * 하트 집계: 순위, 분류·날짜별 수, 나온 영상 합치기
 */
class SavedPlaceStatisticsCalculatorTest {

    @Test
    void 많이_눌린_순위와_분류_날짜_영상별_수() {
        // 최근 순. 15:30Z 는 서울 시각으로 다음 날
        List<SavedPlace> savedPlaces = List.of(
                saved("a", "광장시장", SavedPlaceCategory.RESTAURANT, null, "2026-12-11T15:30:00Z"),
                saved("a", "경복궁", SavedPlaceCategory.ATTRACTION, "english", "2026-12-11T02:00:00Z"),
                saved("b", "경복궁", SavedPlaceCategory.ATTRACTION, "korean", "2026-12-11T01:00:00Z"));
        Map<String, SourceVideo> videoByShareId = Map.of(
                "english", new SourceVideo("english", "서울 여행", "https://youtu.be/abc"),
                "korean", new SourceVideo("korean", "서울 여행", "https://youtu.be/abc"));

        SavedPlaceStatisticsResponse statistics =
                SavedPlaceStatisticsCalculator.calculate(savedPlaces, videoByShareId);

        assertThat(statistics.totalCount()).isEqualTo(3);
        assertThat(statistics.visitorCount()).isEqualTo(2);
        assertThat(statistics.placeCount()).isEqualTo(2);
        assertThat(statistics.topPlaces()).extracting(SavedPlaceStatisticsResponse.RankedPlace::placeName)
                .containsExactly("경복궁", "광장시장");
        assertThat(statistics.topPlaces().get(0).videos()).singleElement()
                .extracting(SavedPlaceStatisticsResponse.SourceVideoCount::count)
                .isEqualTo(2);
        assertThat(statistics.categoryCounts()).extracting(SavedPlaceStatisticsResponse.CategoryCount::count)
                .containsExactly(2, 1, 0);
        assertThat(statistics.dailyCounts()).containsExactly(
                new SavedPlaceStatisticsResponse.DailyCount(LocalDate.of(2026, 12, 11), 2),
                new SavedPlaceStatisticsResponse.DailyCount(LocalDate.of(2026, 12, 12), 1));
    }

    private static SavedPlace saved(
            String clientHash, String placeName, SavedPlaceCategory category, String shareId, String savedAt) {
        return SavedPlace.create(clientHash, placeName, category, shareId, "ko", Instant.parse(savedAt));
    }
}
