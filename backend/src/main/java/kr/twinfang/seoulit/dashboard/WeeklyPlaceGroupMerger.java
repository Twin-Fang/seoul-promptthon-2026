package kr.twinfang.seoulit.dashboard;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;

/**
 * 집계 시점의 같은 곳 합치기 (저장된 place_key는 그대로): 미대조 묶음끼리, 미대조 묶음 > 대조된 공식 장소 묶음
 * 합치는 조건 3개: 정리한 한국어·영어 이름이 다른 미대조 묶음과 같음, 같은 주에 대조된 공식 장소의 한국어·영어 제목과 같음,
 * 같은 영상 안에서 표기만 다른 같은 가게(SameVideoStoreGroupMerger)
 */
public final class WeeklyPlaceGroupMerger {

    private WeeklyPlaceGroupMerger() {
    }

    /**
     * 집계 키별 언급(들어온 순서) > 합친 뒤의 집계 키별 언급 (공식 묶음 먼저, 합쳐진 미대조 언급은 그 뒤에 붙음)
     */
    public static Map<String, List<PlaceMention>> mergeSamePlaces(List<PlaceMention> placeMentions) {
        Map<String, List<PlaceMention>> mentionsByPlaceKey = new LinkedHashMap<>();
        for (PlaceMention placeMention : placeMentions) {
            mentionsByPlaceKey.computeIfAbsent(placeMention.getPlaceKey(), key -> new ArrayList<>()).add(placeMention);
        }
        Map<String, String> officialKeyByTitle = findOfficialKeyByTitle(mentionsByPlaceKey);
        Map<String, List<PlaceMention>> mergedMentionsByPlaceKey = new LinkedHashMap<>();
        mentionsByPlaceKey.forEach((placeKey, groupMentions) -> {
            if (PlaceKeyBuilder.isOfficialKey(placeKey)) {
                mergedMentionsByPlaceKey.put(placeKey, new ArrayList<>(groupMentions));
            }
        });
        // 미대조 묶음: 공식 제목과 같으면 그 묶음으로, 앞선 미대조 묶음과 이름이 같으면 그 묶음으로
        Map<String, String> nameKeyByName = new HashMap<>();
        mentionsByPlaceKey.forEach((placeKey, groupMentions) -> {
            if (PlaceKeyBuilder.isOfficialKey(placeKey)) {
                return;
            }
            Set<String> groupNames = findNormalizedNames(groupMentions);
            String targetPlaceKey = groupNames.stream()
                    .map(officialKeyByTitle::get)
                    .filter(Objects::nonNull)
                    .findFirst()
                    .or(() -> groupNames.stream().map(nameKeyByName::get).filter(Objects::nonNull).findFirst())
                    .orElse(placeKey);
            mergedMentionsByPlaceKey.computeIfAbsent(targetPlaceKey, key -> new ArrayList<>()).addAll(groupMentions);
            if (!PlaceKeyBuilder.isOfficialKey(targetPlaceKey)) {
                groupNames.forEach(groupName -> nameKeyByName.putIfAbsent(groupName, targetPlaceKey));
            }
        });
        return SameVideoStoreGroupMerger.merge(mergedMentionsByPlaceKey);
    }

    // 대조된 공식 장소의 정리한 한국어·영어 제목 > 그 집계 키
    private static Map<String, String> findOfficialKeyByTitle(Map<String, List<PlaceMention>> mentionsByPlaceKey) {
        Map<String, String> officialKeyByTitle = new HashMap<>();
        mentionsByPlaceKey.forEach((placeKey, groupMentions) -> {
            if (!PlaceKeyBuilder.isOfficialKey(placeKey)) {
                return;
            }
            groupMentions.stream()
                    .map(PlaceMention::getOfficialPlace)
                    .filter(Objects::nonNull)
                    .flatMap(officialPlace -> Stream.of(officialPlace.getTitleKo(), officialPlace.getTitleEn()))
                    .map(PlaceKeyBuilder::normalizeName)
                    .filter(title -> !title.isEmpty())
                    .forEach(title -> officialKeyByTitle.putIfAbsent(title, placeKey));
        });
        return officialKeyByTitle;
    }

    // 묶음 안 언급의 정리한 이름 (한국어 이름, 영어 이름, 원문)
    private static Set<String> findNormalizedNames(List<PlaceMention> groupMentions) {
        Set<String> normalizedNames = new LinkedHashSet<>();
        groupMentions.stream()
                .flatMap(placeMention -> Stream.of(
                        placeMention.getNameKo(), placeMention.getNameEn(), placeMention.getNameOriginal()))
                .map(PlaceKeyBuilder::normalizeName)
                .filter(name -> !name.isEmpty())
                .forEach(normalizedNames::add);
        return normalizedNames;
    }

    /**
     * 묶음의 대표 공식 장소 (대조된 언급이 없으면 null)
     */
    public static OfficialPlace findOfficialPlace(List<PlaceMention> groupMentions) {
        return groupMentions.stream()
                .map(PlaceMention::getOfficialPlace)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }
}
