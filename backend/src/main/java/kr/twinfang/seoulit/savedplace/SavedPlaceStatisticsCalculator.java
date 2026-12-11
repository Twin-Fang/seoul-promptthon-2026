package kr.twinfang.seoulit.savedplace;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.common.SeoulTime;

/**
 * 하트 집계: 분류별·날짜별(서울 시각) 수, 장소별 순위와 나온 영상
 */
public final class SavedPlaceStatisticsCalculator {

    static final int TOP_PLACE_COUNT = 50;
    private static final int VIDEO_COUNT_PER_PLACE = 5;

    private SavedPlaceStatisticsCalculator() {
    }

    // savedPlaces 는 최근 순
    public static SavedPlaceStatisticsResponse calculate(
            List<SavedPlace> savedPlaces, Map<String, SourceVideo> videoByShareId) {
        Map<String, List<SavedPlace>> savesByPlaceName =
                savedPlaces.stream().collect(Collectors.groupingBy(SavedPlace::getPlaceName));
        return new SavedPlaceStatisticsResponse(
                savedPlaces.size(),
                (int) savedPlaces.stream().map(SavedPlace::getClientHash).distinct().count(),
                savesByPlaceName.size(),
                countByCategory(savedPlaces),
                countByDate(savedPlaces),
                rankPlaces(savesByPlaceName, videoByShareId));
    }

    // 분류 3개 모두 (0건 포함)
    private static List<SavedPlaceStatisticsResponse.CategoryCount> countByCategory(List<SavedPlace> savedPlaces) {
        return Arrays.stream(SavedPlaceCategory.values())
                .map(category -> new SavedPlaceStatisticsResponse.CategoryCount(
                        category,
                        (int) savedPlaces.stream().filter(saved -> saved.getCategory() == category).count()))
                .toList();
    }

    // 하트가 있는 날만, 날짜 순
    private static List<SavedPlaceStatisticsResponse.DailyCount> countByDate(List<SavedPlace> savedPlaces) {
        return savedPlaces.stream()
                .collect(Collectors.groupingBy(
                        saved -> saved.getCreatedAt().atZone(SeoulTime.ZONE_ID).toLocalDate(),
                        TreeMap::new,
                        Collectors.counting()))
                .entrySet().stream()
                .map(entry -> new SavedPlaceStatisticsResponse.DailyCount(
                        entry.getKey(), entry.getValue().intValue()))
                .toList();
    }

    // 하트 많은 순 > 최근에 눌린 순
    private static List<SavedPlaceStatisticsResponse.RankedPlace> rankPlaces(
            Map<String, List<SavedPlace>> savesByPlaceName, Map<String, SourceVideo> videoByShareId) {
        return savesByPlaceName.values().stream()
                .map(saves -> new SavedPlaceStatisticsResponse.RankedPlace(
                        saves.get(0).getPlaceName(),
                        saves.get(0).getCategory(),
                        saves.size(),
                        saves.get(0).getCreatedAt(),
                        countVideos(saves, videoByShareId)))
                .sorted(Comparator.comparingInt(SavedPlaceStatisticsResponse.RankedPlace::count).reversed()
                        .thenComparing(
                                SavedPlaceStatisticsResponse.RankedPlace::lastSavedAt, Comparator.reverseOrder()))
                .limit(TOP_PLACE_COUNT)
                .toList();
    }

    // 같은 영상의 다른 분석(언어 등)은 하나로 합침
    private static List<SavedPlaceStatisticsResponse.SourceVideoCount> countVideos(
            List<SavedPlace> saves, Map<String, SourceVideo> videoByShareId) {
        return saves.stream()
                .map(SavedPlace::getShareId)
                .filter(Objects::nonNull)
                .map(videoByShareId::get)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(
                        video -> Objects.requireNonNullElse(video.url(), video.shareId())))
                .values().stream()
                .map(videos -> new SavedPlaceStatisticsResponse.SourceVideoCount(
                        videos.get(0).shareId(), videos.get(0).title(), videos.get(0).url(), videos.size()))
                .sorted(Comparator.comparingInt(SavedPlaceStatisticsResponse.SourceVideoCount::count).reversed()
                        .thenComparing(SavedPlaceStatisticsResponse.SourceVideoCount::shareId))
                .limit(VIDEO_COUNT_PER_PLACE)
                .toList();
    }
}
