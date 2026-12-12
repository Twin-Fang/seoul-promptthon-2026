package kr.twinfang.seoulit.dashboard;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.common.ContentLanguageCodes;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.EvidenceVideo;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.MismatchMarkedPlace;
import kr.twinfang.seoulit.dashboard.WeeklyReportResponse.TopPlace;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.video.VideoSource;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 주간 장소 집계: 집계 키로 묶기 > 같은 곳 합치기(WeeklyPlaceGroupMerger) > (영상, 장소) 쌍 단위로 중복 제거 > 오매칭 쌍 제외 > 관심점수 합산 > 점수순 순위
 * 같은 영상을 여러 번 분석해도 쌍은 1번만 계산, 그 쌍의 언급 중 하나라도 오매칭 표시면 쌍 전체 제외
 */
@Component
@RequiredArgsConstructor
public class WeeklyPlaceAggregator {

    private static final String UNKNOWN_LANGUAGE = "unknown";
    private static final double SCORE_ROUNDING_FACTOR = 10.0;
    private static final double SHARE_ROUNDING_FACTOR = 100.0;

    private final InterestScoreCalculator interestScoreCalculator;

    /**
     * 기간 안의 언급 목록(오매칭 표시 포함) > 점수순 장소 목록(rank는 1부터) + 모두 오매칭이라 빠진 곳
     */
    public WeeklyPlaceAggregation aggregatePlaces(List<PlaceMention> placeMentions) {
        Map<String, Map<Long, List<PlaceMention>>> mentionsByVideoIdByPlaceKey = new LinkedHashMap<>();
        WeeklyPlaceGroupMerger.mergeSamePlaces(placeMentions).forEach((placeKey, groupMentions) -> {
            Map<Long, List<PlaceMention>> mentionsByVideoId = new LinkedHashMap<>();
            groupMentions.forEach(placeMention -> mentionsByVideoId
                    .computeIfAbsent(placeMention.getAnalysis().getVideo().getId(), key -> new ArrayList<>())
                    .add(placeMention));
            mentionsByVideoIdByPlaceKey.put(placeKey, mentionsByVideoId);
        });
        List<TopPlace> unrankedPlaces = new ArrayList<>();
        List<MismatchMarkedPlace> mismatchMarkedPlaces = new ArrayList<>();
        mentionsByVideoIdByPlaceKey.forEach((placeKey, mentionsByVideoId) -> {
            TopPlace unrankedPlace = toUnrankedPlace(placeKey, mentionsByVideoId);
            if (unrankedPlace.videoCount() > 0) {
                unrankedPlaces.add(unrankedPlace);
            } else {
                mismatchMarkedPlaces.add(new MismatchMarkedPlace(
                        placeKey, unrankedPlace.displayName(), unrankedPlace.evidenceVideos()));
            }
        });
        unrankedPlaces.sort(Comparator.comparingDouble(TopPlace::interestScore)
                .reversed()
                .thenComparing(Comparator.comparingInt(TopPlace::videoCount).reversed())
                .thenComparing(TopPlace::displayName));
        List<TopPlace> rankedPlaces = new ArrayList<>();
        for (int placeIndex = 0; placeIndex < unrankedPlaces.size(); placeIndex++) {
            rankedPlaces.add(withRank(unrankedPlaces.get(placeIndex), placeIndex + 1));
        }
        return new WeeklyPlaceAggregation(rankedPlaces, mismatchMarkedPlaces);
    }

    /**
     * 집계 결과: 순위에 든 곳, 근거가 모두 오매칭 표시되어 빠진 곳
     */
    public record WeeklyPlaceAggregation(List<TopPlace> rankedPlaces, List<MismatchMarkedPlace> mismatchMarkedPlaces) {
    }

    // 점수·영상 수·언어 분포는 오매칭이 아닌 쌍만, 근거 영상 목록은 오매칭 쌍도 포함
    private TopPlace toUnrankedPlace(String placeKey, Map<Long, List<PlaceMention>> mentionsByVideoId) {
        double interestScore = 0.0;
        int videoCount = 0;
        int submittedCount = 0;
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        List<EvidenceVideo> evidenceVideos = new ArrayList<>();
        for (List<PlaceMention> videoMentions : mentionsByVideoId.values()) {
            // 대표 언급: 이 영상에서 대조된 언급 우선 (합쳐진 미대조 언급만 있으면 그 언급)
            PlaceMention representativeMention = videoMentions.stream()
                    .filter(placeMention -> placeMention.getOfficialPlace() != null)
                    .findFirst()
                    .orElse(videoMentions.get(0));
            Video video = representativeMention.getAnalysis().getVideo();
            boolean isSubmittedByTraveler = videoMentions.stream()
                    .anyMatch(placeMention -> placeMention.getAnalysis().isSubmittedByTraveler());
            boolean isMarkedMismatch = videoMentions.stream().anyMatch(PlaceMention::isMarkedMismatch);
            evidenceVideos.add(toEvidenceVideo(representativeMention, video, isSubmittedByTraveler, isMarkedMismatch));
            if (isMarkedMismatch) {
                continue;
            }
            interestScore += interestScoreCalculator.calculateVideoScore(
                    video.getViewCount(), video.getLikeCount(), video.getCommentCount(), isSubmittedByTraveler);
            videoCount++;
            submittedCount += isSubmittedByTraveler ? 1 : 0;
            videoCountByLanguage.merge(toLanguageKey(video.getContentLanguage()), 1, Integer::sum);
        }
        List<PlaceMention> groupMentions = mentionsByVideoId.values().stream().flatMap(List::stream).toList();
        OfficialPlace officialPlace = WeeklyPlaceGroupMerger.findOfficialPlace(groupMentions);
        PlaceMention firstMention = groupMentions.stream()
                .filter(placeMention -> placeMention.getOfficialPlace() != null)
                .findFirst()
                .orElse(groupMentions.get(0));
        return new TopPlace(
                0,
                placeKey,
                chooseDisplayName(firstMention),
                officialPlace != null && officialPlace.getCategoryGroup() != null
                        ? officialPlace.getCategoryGroup()
                        : firstMention.getCategory(),
                roundTo(interestScore, SCORE_ROUNDING_FACTOR),
                videoCount,
                submittedCount,
                toLanguageShare(videoCountByLanguage, videoCount),
                // 이름 키로 남은 묶음도 공식 장소와 대조된 언급이 있으면 있는 곳
                officialPlace != null || PlaceKeyBuilder.isOfficialKey(placeKey),
                officialPlace == null ? List.of() : officialPlace.findMissingLanguageList(),
                evidenceVideos);
    }

    // 한국어 우선: 공식 한국어 제목 > 추출한 한국어 이름 > 원문
    private String chooseDisplayName(PlaceMention placeMention) {
        OfficialPlace officialPlace = placeMention.getOfficialPlace();
        if (officialPlace != null && officialPlace.getTitleKo() != null) {
            return officialPlace.getTitleKo();
        }
        return placeMention.getNameKo() != null ? placeMention.getNameKo() : placeMention.getNameOriginal();
    }

    // 근거 영상의 유입 경로: 여행자가 넣었으면 SUBMITTED, 아니면 영상의 원래 경로
    private EvidenceVideo toEvidenceVideo(
            PlaceMention placeMention, Video video, boolean isSubmittedByTraveler, boolean isMarkedMismatch) {
        VideoSource evidenceSource = isSubmittedByTraveler ? VideoSource.SUBMITTED : video.getSource();
        return new EvidenceVideo(
                placeMention.getId(),
                video.getTitle(),
                video.getUrl(),
                video.getChannelTitle(),
                placeMention.getEvidence(),
                evidenceSource.name(),
                video.getViewCount(),
                video.getLikeCount(),
                video.getCommentCount(),
                isMarkedMismatch,
                placeMention.getOfficialPlace() != null,
                SeoulTime.toOffsetDateTime(placeMention.getAnalysis().getCreatedAt()));
    }

    private Map<String, Double> toLanguageShare(Map<String, Integer> videoCountByLanguage, int videoCount) {
        Map<String, Double> languageShare = new LinkedHashMap<>();
        videoCountByLanguage.forEach((language, languageVideoCount) ->
                languageShare.put(language, roundTo((double) languageVideoCount / videoCount, SHARE_ROUNDING_FACTOR)));
        return languageShare;
    }

    static String toLanguageKey(String contentLanguage) {
        return contentLanguage == null || contentLanguage.isBlank()
                ? UNKNOWN_LANGUAGE
                : ContentLanguageCodes.toGroupingCode(contentLanguage);
    }

    private TopPlace withRank(TopPlace place, int rank) {
        return new TopPlace(
                rank, place.placeKey(), place.displayName(), place.category(), place.interestScore(),
                place.videoCount(), place.submittedCount(), place.languageShare(), place.isInVisitSeoul(),
                place.missingLanguages(), place.evidenceVideos());
    }

    private double roundTo(double number, double roundingFactor) {
        return Math.round(number * roundingFactor) / roundingFactor;
    }
}
