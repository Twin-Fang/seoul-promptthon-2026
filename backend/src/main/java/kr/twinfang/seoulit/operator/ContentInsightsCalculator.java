package kr.twinfang.seoulit.operator;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.common.ContentLanguageCodes;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.ContentInsights;
import kr.twinfang.seoulit.operator.OperatorResponses.PlaceViewShare;
import kr.twinfang.seoulit.operator.OperatorResponses.RatioSlice;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoLists;
import org.springframework.stereotype.Component;

/**
 * 콘텐츠 분석 그래프 계산: 장소별 영상 조회수 막대그래프, 영상 언어 비율, 장소 상태 비율
 * 같은 영상에만 나온 장소는 한 줄로 묶음 (같은 조회수가 장소 수만큼 되풀이되지 않게 함)
 */
@Component
public class ContentInsightsCalculator {

    // 막대그래프에 그리는 줄 수
    private static final int TOP_VIEWED_PLACE_COUNT = 8;
    // 원그래프에 따로 그리는 언어 수 (나머지와 언어 미상은 기타)
    private static final int NAMED_LANGUAGE_COUNT = 5;
    static final String OTHER_LANGUAGE_CODE = "other";
    private static final String UNKNOWN_LANGUAGE_CODE = "unknown";

    // 장소 상태 코드: 비짓서울에서 찾았고 빠진 언어 없음 / 찾았지만 빠진 언어 있음 / 못 찾았지만 실재 확인 / 실재도 확인 못 함
    static final String STATUS_CONFIRMED = "CONFIRMED";
    static final String STATUS_NEEDS_TRANSLATION = "NEEDS_TRANSLATION";
    static final String STATUS_NOT_REGISTERED = "NOT_REGISTERED";
    static final String STATUS_NEEDS_VERIFICATION = "NEEDS_VERIFICATION";
    private static final List<String> STATUS_ORDER = List.of(
            STATUS_CONFIRMED, STATUS_NEEDS_TRANSLATION, STATUS_NOT_REGISTERED, STATUS_NEEDS_VERIFICATION);

    /**
     * checks: 비짓서울 조회 결과 (조회 도구를 못 쓰면 빈 값), registeredNames: 비짓서울 새 소식에 올라온 정규화 이름
     */
    public ContentInsights calculate(
            List<OperatorPlace> places,
            TodoLists lists,
            Optional<Map<String, VisitSeoulCheck>> checks,
            Set<String> registeredNames) {
        return new ContentInsights(
                calculateTopViewedPlaces(places, registeredNames),
                calculateLanguageRatios(places),
                calculatePlaceStatusRatios(places, lists, checks.orElseGet(Map::of)));
    }

    // 같은 영상에만 나온 장소는 한 줄로 묶음 > 영상 조회수 합이 큰 순 상위 (조회수를 하나도 모르는 곳은 뺌)
    private List<PlaceViewShare> calculateTopViewedPlaces(List<OperatorPlace> places, Set<String> registeredNames) {
        Map<Set<Long>, List<OperatorPlace>> placesByVideoIds = places.stream()
                .collect(Collectors.groupingBy(OperatorPlace::videoIds, LinkedHashMap::new, Collectors.toList()));
        return placesByVideoIds.values().stream()
                .map(placeGroup -> toPlaceViewShare(placeGroup, registeredNames))
                .filter(placeViewShare -> placeViewShare.viewShare() >= 1)
                .sorted(Comparator.comparingLong(PlaceViewShare::viewShare).reversed()
                        .thenComparing(PlaceViewShare::placeKey))
                .limit(TOP_VIEWED_PLACE_COUNT)
                .toList();
    }

    // 나온 영상이 같은 장소 묶음 > 한 줄 ("첫 장소 외 N곳", 모두 등록된 곳일 때만 등록됨)
    private PlaceViewShare toPlaceViewShare(List<OperatorPlace> placeGroup, Set<String> registeredNames) {
        OperatorPlace leadPlace = placeGroup.get(0);
        long totalViewCount = leadPlace.videos().stream()
                .filter(video -> video.viewCount() != null)
                .mapToLong(OperatorVideo::viewCount)
                .sum();
        long languageCount = leadPlace.videos().stream()
                .map(video -> toLanguageGroupCode(video.language()))
                .filter(languageCode -> !UNKNOWN_LANGUAGE_CODE.equals(languageCode))
                .distinct()
                .count();
        String displayName = placeGroup.size() == 1
                ? leadPlace.displayName()
                : "%s 외 %d곳".formatted(leadPlace.displayName(), placeGroup.size() - 1);
        return new PlaceViewShare(
                leadPlace.placeKey(), displayName, totalViewCount, leadPlace.videoCount(),
                Math.toIntExact(languageCount),
                placeGroup.stream().allMatch(place -> isRegistered(place, registeredNames)));
    }

    private boolean isRegistered(OperatorPlace place, Set<String> registeredNames) {
        return place.names().stream().map(PlaceKeyBuilder::normalizeName).anyMatch(registeredNames::contains);
    }

    // 영상 언어 비율: 같은 영상은 한 번만 (여러 장소에 나와도), 많은 5개 언어 + 기타
    private List<RatioSlice> calculateLanguageRatios(List<OperatorPlace> places) {
        Map<Long, String> languageCodeByVideoId = new LinkedHashMap<>();
        places.stream()
                .flatMap(place -> place.videos().stream())
                .filter(video -> video.videoId() != null)
                .forEach(video -> languageCodeByVideoId.putIfAbsent(video.videoId(), toLanguageGroupCode(video.language())));
        Map<String, Integer> videoCountByLanguage = new HashMap<>();
        languageCodeByVideoId.values().forEach(languageCode -> videoCountByLanguage.merge(languageCode, 1, Integer::sum));
        List<String> namedLanguageCodes = videoCountByLanguage.entrySet().stream()
                .filter(entry -> !UNKNOWN_LANGUAGE_CODE.equals(entry.getKey()) && !OTHER_LANGUAGE_CODE.equals(entry.getKey()))
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
                .limit(NAMED_LANGUAGE_COUNT)
                .map(Map.Entry::getKey)
                .toList();
        Map<String, Integer> countBySlice = new LinkedHashMap<>();
        namedLanguageCodes.forEach(languageCode -> countBySlice.put(languageCode, videoCountByLanguage.get(languageCode)));
        int otherCount = videoCountByLanguage.entrySet().stream()
                .filter(entry -> !namedLanguageCodes.contains(entry.getKey()))
                .mapToInt(Map.Entry::getValue)
                .sum();
        if (otherCount > 0) {
            countBySlice.put(OTHER_LANGUAGE_CODE, otherCount);
        }
        return toRatioSlices(countBySlice);
    }

    // 장소 상태 비율: 비짓서울 조회를 마친 장소만 (조회 못 한 곳은 상태를 모르므로 뺌)
    private List<RatioSlice> calculatePlaceStatusRatios(
            List<OperatorPlace> places, TodoLists lists, Map<String, VisitSeoulCheck> checkByKey) {
        Set<String> translateKeys = toPlaceKeys(lists.translate());
        Set<String> notRegisteredKeys = toPlaceKeys(lists.newContent());
        Set<String> needsVerificationKeys = toPlaceKeys(lists.verify());
        Map<String, Integer> countByStatus = new LinkedHashMap<>();
        STATUS_ORDER.forEach(status -> countByStatus.put(status, 0));
        for (OperatorPlace place : places) {
            String status = findStatus(place.placeKey(), checkByKey, translateKeys, notRegisteredKeys, needsVerificationKeys);
            if (status != null) {
                countByStatus.merge(status, 1, Integer::sum);
            }
        }
        countByStatus.values().removeIf(count -> count == 0);
        return toRatioSlices(countByStatus);
    }

    // 번역 필요 > 정상 확인(비짓서울에서 찾음) > 미등록 > 검증 필요, 어디에도 없으면 null
    private String findStatus(
            String placeKey,
            Map<String, VisitSeoulCheck> checkByKey,
            Set<String> translateKeys,
            Set<String> notRegisteredKeys,
            Set<String> needsVerificationKeys) {
        if (translateKeys.contains(placeKey)) {
            return STATUS_NEEDS_TRANSLATION;
        }
        VisitSeoulCheck check = checkByKey.get(placeKey);
        if (check != null && check.isFound()) {
            return STATUS_CONFIRMED;
        }
        if (notRegisteredKeys.contains(placeKey)) {
            return STATUS_NOT_REGISTERED;
        }
        return needsVerificationKeys.contains(placeKey) ? STATUS_NEEDS_VERIFICATION : null;
    }

    private Set<String> toPlaceKeys(List<TodoItem> items) {
        return items.stream().map(TodoItem::placeKey).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    // 개수 > 비율 (조각 순서는 받은 순서, 합이 0이면 빈 목록)
    private List<RatioSlice> toRatioSlices(Map<String, Integer> countBySlice) {
        int totalCount = countBySlice.values().stream().mapToInt(Integer::intValue).sum();
        if (totalCount == 0) {
            return List.of();
        }
        List<RatioSlice> slices = new ArrayList<>();
        countBySlice.forEach((code, count) -> slices.add(new RatioSlice(code, count, (double) count / totalCount)));
        return List.copyOf(slices);
    }

    // zh-CN, zh-TW > zh (대소문자 무시), 비어 있으면 unknown
    private String toLanguageGroupCode(String language) {
        if (language == null || language.isBlank()) {
            return UNKNOWN_LANGUAGE_CODE;
        }
        return ContentLanguageCodes.toGroupingCode(language.trim().split("-")[0].toLowerCase(Locale.ROOT));
    }
}
