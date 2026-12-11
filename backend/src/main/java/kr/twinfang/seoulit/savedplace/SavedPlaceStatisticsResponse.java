package kr.twinfang.seoulit.savedplace;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * 하트 집계 (관리자): 전체 수, 분류·날짜별 수, 많이 눌린 장소 순위
 */
public record SavedPlaceStatisticsResponse(
        int totalCount,
        int visitorCount,
        int placeCount,
        List<CategoryCount> categoryCounts,
        List<DailyCount> dailyCounts,
        List<RankedPlace> topPlaces) {

    public record CategoryCount(SavedPlaceCategory category, int count) {
    }

    public record DailyCount(LocalDate date, int count) {
    }

    // videos: 이 장소에 하트를 누른 결과 화면의 영상 (많은 순, 분석이 삭제된 하트는 빠짐)
    public record RankedPlace(
            String placeName,
            SavedPlaceCategory category,
            int count,
            Instant lastSavedAt,
            List<SourceVideoCount> videos) {
    }

    public record SourceVideoCount(String shareId, String title, String url, int count) {
    }
}
