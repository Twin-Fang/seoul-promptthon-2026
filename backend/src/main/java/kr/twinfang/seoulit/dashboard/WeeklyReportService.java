package kr.twinfang.seoulit.dashboard;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.dashboard.WeeklyPlaceAggregator.WeeklyPlaceAggregation;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.LanguageGap;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.MissingPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.VideoCounts;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.visitseoul.FoundationDataStatusService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 주간 리포트: 주간 범위 계산 > 영상 수 집계 > 장소 순위 > 할 일 목록 2개(미대조, 언어 공백) > 오매칭으로 빠진 곳
 * 집계 테이블 없이 조회할 때 계산
 */
@Service
@RequiredArgsConstructor
public class WeeklyReportService {

    private static final int DAYS_PER_WEEK = 7;
    private static final int MAXIMUM_TOP_PLACE_COUNT = 20;

    private final AnalysisRepository analysisRepository;
    private final PlaceMentionRepository placeMentionRepository;
    private final WeeklyPlaceAggregator weeklyPlaceAggregator;
    private final InterestScoreCalculator interestScoreCalculator;
    private final FoundationDataStatusService foundationDataStatusService;

    /**
     * 주간 리포트 1건 (weekStart가 null이면 이번 주, 주중 날짜를 주면 그 주 월요일로 맞춤)
     */
    public WeeklyReportResponse buildWeeklyReport(LocalDate requestedWeekStart) {
        LocalDate weekStart = resolveWeekStart(requestedWeekStart);
        Instant rangeStart = SeoulTime.toStartOfDayInstant(weekStart);
        Instant rangeEnd = SeoulTime.toStartOfDayInstant(weekStart.plusDays(DAYS_PER_WEEK));
        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(
                placeMentionRepository.findCompletedMentionsInRange(rangeStart, rangeEnd));
        List<TopPlace> rankedPlaces = placeAggregation.rankedPlaces();
        return new WeeklyReportResponse(
                weekStart,
                weekStart.plusDays(DAYS_PER_WEEK - 1),
                countVideos(analysisRepository.findCompletedInRange(rangeStart, rangeEnd)),
                foundationDataStatusService.findCurrentStatus(),
                interestScoreCalculator.describeFormula(),
                rankedPlaces.stream().limit(MAXIMUM_TOP_PLACE_COUNT).toList(),
                findMissingPlaces(rankedPlaces),
                findLanguageGaps(rankedPlaces),
                placeAggregation.mismatchMarkedPlaces());
    }

    /**
     * 요청 날짜 > 그 주 월요일 (null이면 이번 주 월요일)
     */
    public LocalDate resolveWeekStart(LocalDate requestedWeekStart) {
        return requestedWeekStart == null
                ? SeoulTime.findCurrentWeekStart()
                : SeoulTime.findWeekStart(requestedWeekStart);
    }

    // 같은 영상을 여러 번 분석해도 1개로 계산
    private VideoCounts countVideos(List<Analysis> analyses) {
        Map<Long, Video> videoById = new LinkedHashMap<>();
        analyses.forEach(analysis -> videoById.putIfAbsent(analysis.getVideo().getId(), analysis.getVideo()));
        Map<String, Integer> videoCountByLanguage = new TreeMap<>();
        videoById.values().forEach(video -> videoCountByLanguage.merge(
                WeeklyPlaceAggregator.toLanguageKey(video.getContentLanguage()), 1, Integer::sum));
        return new VideoCounts(
                videoById.size(),
                countBySource(videoById, VideoSource.COLLECTED),
                countBySource(videoById, VideoSource.SAMPLE),
                countBySource(videoById, VideoSource.SUBMITTED),
                videoCountByLanguage);
    }

    private int countBySource(Map<Long, Video> videoById, VideoSource source) {
        return (int) videoById.values().stream().filter(video -> video.getSource() == source).count();
    }

    private List<MissingPlace> findMissingPlaces(List<TopPlace> rankedPlaces) {
        return rankedPlaces.stream()
                .filter(place -> !place.isInVisitSeoul())
                .map(place -> new MissingPlace(
                        place.placeKey(), place.displayName(), place.interestScore(), place.videoCount()))
                .toList();
    }

    private List<LanguageGap> findLanguageGaps(List<TopPlace> rankedPlaces) {
        return rankedPlaces.stream()
                .filter(place -> place.isInVisitSeoul() && !place.missingLanguages().isEmpty())
                .map(place -> new LanguageGap(
                        place.placeKey(), place.displayName(), place.interestScore(), place.missingLanguages()))
                .toList();
    }
}
