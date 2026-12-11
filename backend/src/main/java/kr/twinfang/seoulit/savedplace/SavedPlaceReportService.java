package kr.twinfang.seoulit.savedplace;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 관리자 하트 조회: 기간·분류로 거름 > 영상 정보 붙임 > 집계 또는 기록 목록
 */
@Service
@RequiredArgsConstructor
public class SavedPlaceReportService {

    static final int RECORD_PAGE_SIZE = 50;

    private final SavedPlaceRepository savedPlaceRepository;
    private final AnalysisRepository analysisRepository;

    public SavedPlaceStatisticsResponse findStatistics(Integer days, SavedPlaceCategory category) {
        List<SavedPlace> savedPlaces = findSavedPlaces(days, category);
        return SavedPlaceStatisticsCalculator.calculate(savedPlaces, findVideos(savedPlaces));
    }

    // page: 0부터
    public SavedPlaceRecordsResponse findRecords(Integer days, SavedPlaceCategory category, int page) {
        if (page < 0) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "page must be 0 or more.");
        }
        List<SavedPlace> savedPlaces = findSavedPlaces(days, category);
        List<SavedPlace> pageRows = savedPlaces.stream()
                .skip((long) page * RECORD_PAGE_SIZE)
                .limit(RECORD_PAGE_SIZE)
                .toList();
        Map<String, SourceVideo> videoByShareId = findVideos(pageRows);
        return new SavedPlaceRecordsResponse(savedPlaces.size(), page, RECORD_PAGE_SIZE,
                pageRows.stream().map(saved -> toRecord(saved, videoByShareId)).toList());
    }

    // days 없으면 전체 기간
    private List<SavedPlace> findSavedPlaces(Integer days, SavedPlaceCategory category) {
        if (days != null && (days < 1 || days > 366)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "days must be between 1 and 366.");
        }
        Instant rangeStart = days == null ? Instant.EPOCH : Instant.now().minus(Duration.ofDays(days));
        return savedPlaceRepository.findByCreatedAtGreaterThanEqualOrderByCreatedAtDescIdDesc(rangeStart).stream()
                .filter(saved -> category == null || saved.getCategory() == category)
                .toList();
    }

    private Map<String, SourceVideo> findVideos(List<SavedPlace> savedPlaces) {
        List<String> shareIds = savedPlaces.stream()
                .map(SavedPlace::getShareId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (shareIds.isEmpty()) {
            return Map.of();
        }
        return analysisRepository.findWithVideoByShareIds(shareIds).stream()
                .map(analysis -> new SourceVideo(
                        analysis.getShareId(), analysis.getVideo().getTitle(), analysis.getVideo().getUrl()))
                .collect(Collectors.toMap(SourceVideo::shareId, Function.identity()));
    }

    private SavedPlaceRecordsResponse.Record toRecord(SavedPlace saved, Map<String, SourceVideo> videoByShareId) {
        SourceVideo video = saved.getShareId() == null ? null : videoByShareId.get(saved.getShareId());
        return new SavedPlaceRecordsResponse.Record(
                saved.getPlaceName(),
                saved.getCategory(),
                saved.getCreatedAt(),
                saved.getUiLanguage(),
                video == null ? null : video.shareId(),
                video == null ? null : video.title(),
                video == null ? null : video.url());
    }
}
