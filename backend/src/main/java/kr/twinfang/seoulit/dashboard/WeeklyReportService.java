package kr.twinfang.seoulit.dashboard;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.Analysis;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.MatchStatus;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.calllog.CallLogRecorder.TokenUsage;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.dashboard.CollectionFunnelCalculator.FunnelMention;
import kr.twinfang.seoulit.dashboard.WeeklyInsightAggregator.WeeklyInsightSummary;
import kr.twinfang.seoulit.dashboard.WeeklyPlaceAggregator.WeeklyPlaceAggregation;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.CollectionFunnel;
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
    private final WeeklyInsightAggregator weeklyInsightAggregator;
    private final ProcessingSummaryCalculator processingSummaryCalculator;
    private final CallLogRecorder callLogRecorder;

    /**
     * 주간 리포트 1건 (weekStart가 null이면 이번 주, 주중 날짜를 주면 그 주 월요일로 맞춤)
     */
    public WeeklyReportResponse buildWeeklyReport(LocalDate requestedWeekStart) {
        LocalDate weekStart = resolveWeekStart(requestedWeekStart);
        Instant rangeStart = SeoulTime.toStartOfDayInstant(weekStart);
        Instant rangeEnd = SeoulTime.toStartOfDayInstant(weekStart.plusDays(DAYS_PER_WEEK));
        List<PlaceMention> completedMentions =
                placeMentionRepository.findCompletedMentionsInRange(rangeStart, rangeEnd);
        WeeklyPlaceAggregation placeAggregation = weeklyPlaceAggregator.aggregatePlaces(completedMentions);
        List<TopPlace> rankedPlaces = placeAggregation.rankedPlaces();
        List<Analysis> completedAnalyses = analysisRepository.findCompletedInRange(rangeStart, rangeEnd);
        WeeklyInsightSummary insightSummary =
                weeklyInsightAggregator.aggregateInsights(findLatestInsightJsonByVideoId(completedAnalyses));
        TokenUsage tokenUsage = callLogRecorder.sumTokensOfCompletedAnalyses(rangeStart, rangeEnd);
        return new WeeklyReportResponse(
                weekStart,
                weekStart.plusDays(DAYS_PER_WEEK - 1),
                countVideos(completedAnalyses),
                foundationDataStatusService.findCurrentStatus(),
                interestScoreCalculator.describeFormula(),
                rankedPlaces.stream().limit(MAXIMUM_TOP_PLACE_COUNT).toList(),
                findMissingPlaces(rankedPlaces),
                findLanguageGaps(rankedPlaces),
                placeAggregation.mismatchMarkedPlaces(),
                insightSummary.topThemes(),
                insightSummary.topFoods(),
                processingSummaryCalculator.calculate(
                        completedAnalyses.size(),
                        completedAnalyses.stream().mapToLong(Analysis::getElapsedMilliseconds).sum(),
                        tokenUsage.inputTokens(),
                        tokenUsage.outputTokens()),
                calculateCollectionFunnel(completedAnalyses, completedMentions));
    }

    // 수집(COLLECTED) 영상만 대상
    private CollectionFunnel calculateCollectionFunnel(
            List<Analysis> completedAnalyses, List<PlaceMention> completedMentions) {
        Set<String> collectedVideoKeys = completedAnalyses.stream()
                .map(Analysis::getVideo)
                .filter(video -> video.getSource() == VideoSource.COLLECTED)
                .map(Video::getExternalVideoId)
                .collect(Collectors.toSet());
        List<FunnelMention> funnelMentions = completedMentions.stream()
                .map(placeMention -> new FunnelMention(
                        placeMention.getAnalysis().getVideo().getExternalVideoId(),
                        placeMention.getPlaceKey(),
                        placeMention.getMatchStatus() == MatchStatus.MATCHED))
                .toList();
        return CollectionFunnelCalculator.calculate(collectedVideoKeys, funnelMentions);
    }

    // 영상별 가장 최근 분석의 요약 정보 (분석 ID 오름차순으로 넣어 뒤의 값이 남게 함)
    private Map<Long, String> findLatestInsightJsonByVideoId(List<Analysis> completedAnalyses) {
        Map<Long, String> latestInsightJsonByVideoId = new LinkedHashMap<>();
        completedAnalyses.stream()
                .sorted(Comparator.comparing(Analysis::getId))
                .filter(analysis -> analysis.getInsightJson() != null)
                .forEach(analysis ->
                        latestInsightJsonByVideoId.put(analysis.getVideo().getId(), analysis.getInsightJson()));
        return latestInsightJsonByVideoId;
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
