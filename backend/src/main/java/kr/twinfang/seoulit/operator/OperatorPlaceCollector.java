package kr.twinfang.seoulit.operator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.common.ContentLanguageCodes;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.dashboard.WeeklyPlaceGroupMerger;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.video.Video;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;
import org.springframework.stereotype.Component;

/**
 * 장소 언급 > 장소 목록: 같은 곳을 합치고 (영상, 장소) 쌍 단위로 셈
 * 쌍에 오매칭 표시가 하나라도 있으면 그 쌍은 제외
 */
@Component
public class OperatorPlaceCollector {

    private static final String UNKNOWN_LANGUAGE = "unknown";
    // 데이터 서버는 장소 이름을 5개까지만 봄
    private static final int MAXIMUM_NAME_COUNT = 5;

    /**
     * 조회수 합이 큰 장소부터
     */
    public List<OperatorPlace> collect(List<PlaceMention> placeMentions) {
        return WeeklyPlaceGroupMerger.mergeSamePlaces(placeMentions).entrySet().stream()
                .map(group -> Map.entry(group.getKey(), findCountedMentionsByVideoId(group.getValue())))
                .filter(group -> !group.getValue().isEmpty())
                .map(group -> toPlace(group.getKey(), group.getValue()))
                .sorted(Comparator.comparingLong(OperatorPlace::viewCount).reversed())
                .toList();
    }

    // 영상별 언급 (오매칭 표시가 있는 영상은 뺌)
    private Map<Long, List<PlaceMention>> findCountedMentionsByVideoId(List<PlaceMention> groupMentions) {
        Map<Long, List<PlaceMention>> mentionsByVideoId = groupMentions.stream()
                .collect(Collectors.groupingBy(
                        placeMention -> placeMention.getAnalysis().getVideo().getId(),
                        LinkedHashMap::new,
                        Collectors.toList()));
        mentionsByVideoId.values()
                .removeIf(videoMentions -> videoMentions.stream().anyMatch(PlaceMention::isMarkedMismatch));
        return mentionsByVideoId;
    }

    private OperatorPlace toPlace(String placeKey, Map<Long, List<PlaceMention>> mentionsByVideoId) {
        List<PlaceMention> countedMentions = mentionsByVideoId.values().stream().flatMap(List::stream).toList();
        OfficialPlace officialPlace = WeeklyPlaceGroupMerger.findOfficialPlace(countedMentions);
        // 대표 언급: 공식 장소와 대조된 것 먼저
        PlaceMention representativeMention = countedMentions.stream()
                .filter(placeMention -> placeMention.getOfficialPlace() != null)
                .findFirst()
                .orElse(countedMentions.get(0));
        List<OperatorVideo> videos = mentionsByVideoId.values().stream()
                .map(videoMentions -> toVideo(videoMentions.get(0)))
                .toList();
        return new OperatorPlace(
                placeKey,
                chooseDisplayName(officialPlace, representativeMention),
                collectNames(officialPlace, countedMentions),
                officialPlace != null && officialPlace.getCategoryGroup() != null
                        ? officialPlace.getCategoryGroup()
                        : representativeMention.getCategory(),
                countedMentions.stream()
                        .map(PlaceMention::getAreaHint)
                        .filter(Objects::nonNull)
                        .findFirst()
                        .orElse(null),
                countedMentions.stream()
                        .map(PlaceMention::getAreaHintKo)
                        .filter(Objects::nonNull)
                        .findFirst()
                        .orElse(null),
                representativeMention.getEvidence(),
                officialPlace == null ? null : officialPlace.getBaseId(),
                videos.stream()
                        .map(OperatorVideo::viewCount)
                        .filter(Objects::nonNull)
                        .mapToLong(Long::longValue)
                        .sum(),
                videos.size(),
                countVideosByLanguage(videos),
                Set.copyOf(mentionsByVideoId.keySet()),
                videos);
    }

    // 한국어 우선: 공식 한국어 제목 > 추출한 한국어 이름 > 원문
    private String chooseDisplayName(OfficialPlace officialPlace, PlaceMention representativeMention) {
        if (officialPlace != null && officialPlace.getTitleKo() != null) {
            return officialPlace.getTitleKo();
        }
        return representativeMention.getNameKo() != null
                ? representativeMention.getNameKo()
                : representativeMention.getNameOriginal();
    }

    // 공식 제목 > 한국어 이름 > 영어 이름 > 원문 (공식 제목이 잘리면 비짓서울에 있는 곳을 없다고 판단함)
    private List<String> collectNames(OfficialPlace officialPlace, List<PlaceMention> countedMentions) {
        Stream<String> officialTitles = officialPlace == null
                ? Stream.empty()
                : Stream.of(officialPlace.getTitleKo(), officialPlace.getTitleEn());
        List<Function<PlaceMention, String>> nameReaders =
                List.of(PlaceMention::getNameKo, PlaceMention::getNameEn, PlaceMention::getNameOriginal);
        Stream<String> extractedNames =
                nameReaders.stream().flatMap(nameReader -> countedMentions.stream().map(nameReader));
        return Stream.concat(officialTitles, extractedNames)
                .filter(name -> name != null && !name.isBlank())
                .distinct()
                .limit(MAXIMUM_NAME_COUNT)
                .toList();
    }

    private OperatorVideo toVideo(PlaceMention placeMention) {
        Video video = placeMention.getAnalysis().getVideo();
        Instant publishedAt = video.getPublishedAt() != null
                ? video.getPublishedAt()
                : placeMention.getAnalysis().getCreatedAt();
        return new OperatorVideo(
                video.getId(),
                video.getTitle(),
                video.getUrl(),
                video.getChannelTitle(),
                video.getViewCount(),
                ContentLanguageCodes.toGroupingCode(video.getContentLanguage()),
                LocalDate.ofInstant(publishedAt, SeoulTime.ZONE_ID),
                placeMention.getEvidence());
    }

    private Map<String, Integer> countVideosByLanguage(List<OperatorVideo> videos) {
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        videos.forEach(video -> videoCountByLanguage.merge(
                video.language() == null || video.language().isBlank()
                        ? UNKNOWN_LANGUAGE
                        : ContentLanguageCodes.toGroupingCode(video.language()),
                1,
                Integer::sum));
        return Collections.unmodifiableMap(videoCountByLanguage);
    }
}
