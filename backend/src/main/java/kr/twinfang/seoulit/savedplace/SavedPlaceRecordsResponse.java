package kr.twinfang.seoulit.savedplace;

import java.time.Instant;
import java.util.List;

/**
 * 하트 전체 기록 (관리자): 최근 순, 쪽 단위. 누른 사람을 알 수 있는 값은 내보내지 않음
 */
public record SavedPlaceRecordsResponse(int totalCount, int page, int pageSize, List<Record> records) {

    public record Record(
            String placeName,
            SavedPlaceCategory category,
            Instant savedAt,
            String uiLanguage,
            String shareId,
            String videoTitle,
            String videoUrl) {
    }
}
