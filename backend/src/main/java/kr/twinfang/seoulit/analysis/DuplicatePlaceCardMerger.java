package kr.twinfang.seoulit.analysis;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.AnalysisResponse.PlaceCard;
import kr.twinfang.seoulit.common.GeoDistanceCalculator;
import kr.twinfang.seoulit.timeline.VideoTimeline;

/**
 * 같은 장소 카드 합치기: 공식 id 같음 > 합침, 공식 id 없는 쪽은 정규화 이름 같고 200m 이내(좌표 없으면 이름만)일 때 합침
 * 괄호 설명·지점명 유무만 다른 같은 가게도 합침 (SameStoreNameMatcher, 후보 묶음이 하나일 때만)
 * 공식 id가 서로 다르면 이름이 같아도 다른 장소, 애매하면 합치지 않음 (응답 시점 적용: 저장된 옛 결과 포함)
 * 예외 1: 같은 영상에서 둘 다 공식 장소가 없고 한 글자만 다른 긴 이름은 한 카드 (포스톤주·포스톤즈, 후보 묶음이 하나일 때만)
 * 예외 2: 같은 영상의 같은 체인(음식점·쇼핑, 이름 앞부분 같음)은 지점(공식 id)이 달라도 한 카드 (올리브영 명동거리점·명동점)
 */
public final class DuplicatePlaceCardMerger {

    // 이름만 같은 장소를 같은 곳으로 보는 최대 거리 (미터)
    private static final double SAME_NAME_MAXIMUM_DISTANCE_METERS = 200.0;
    private static final String EVIDENCE_DELIMITER = " / ";

    private DuplicatePlaceCardMerger() {
    }

    /**
     * 응답 > 중복을 합친 응답 (장소 카드, 타임라인의 장소 번호·등장 구간 함께 정리)
     */
    public static AnalysisResponse mergeDuplicates(AnalysisResponse response) {
        List<PlaceCard> placeCards = response.places();
        if (placeCards == null || placeCards.size() < 2) {
            return response;
        }
        List<List<PlaceCard>> groups = groupSamePlaces(placeCards);
        if (groups.size() == placeCards.size()) {
            return response;
        }
        List<PlaceCard> mergedCards = new ArrayList<>();
        Map<Long, Long> keeperIdByMergedId = new HashMap<>();
        for (List<PlaceCard> group : groups) {
            PlaceCard keeperCard = group.stream()
                    .filter(placeCard -> placeCard.matchStatus() == MatchStatus.MATCHED)
                    .findFirst()
                    .orElse(group.get(0));
            group.forEach(placeCard -> keeperIdByMergedId.put(placeCard.placeMentionId(), keeperCard.placeMentionId()));
            mergedCards.add(group.size() == 1 ? keeperCard : keeperCard.withEvidence(joinEvidence(keeperCard, group)));
        }
        VideoTimeline mergedTimeline =
                response.timeline() == null ? null : response.timeline().withMergedPlaces(keeperIdByMergedId);
        return response.withTimeline(response.status(), mergedCards, mergedTimeline);
    }

    // 입력 순서를 지키며 같은 장소끼리 묶음 (묶음 위치는 가장 이른 카드)
    private static List<List<PlaceCard>> groupSamePlaces(List<PlaceCard> placeCards) {
        List<List<PlaceCard>> groups = new ArrayList<>();
        for (PlaceCard placeCard : placeCards) {
            List<PlaceCard> sameGroup = groups.stream()
                    .filter(group -> canJoinGroup(group, placeCard))
                    .findFirst()
                    .orElseGet(() -> findOnlyLooseGroup(groups, placeCard));
            if (sameGroup == null) {
                sameGroup = joinSameChainGroups(groups, placeCard);
            }
            if (sameGroup == null) {
                sameGroup = findOnlySimilarSpellingGroup(groups, placeCard);
            }
            if (sameGroup == null) {
                groups.add(new ArrayList<>(List.of(placeCard)));
            } else {
                sameGroup.add(placeCard);
            }
        }
        return groups;
    }

    // 표기만 다른 같은 가게(괄호 설명, 지점명 유무): 묶음 전원과 같고 후보 묶음이 하나뿐일 때만 (애매하면 null)
    private static List<PlaceCard> findOnlyLooseGroup(List<List<PlaceCard>> groups, PlaceCard candidate) {
        List<List<PlaceCard>> looseGroups = groups.stream()
                .filter(group -> group.stream().noneMatch(member -> isDifferentOfficialPlace(member, candidate)))
                .filter(group -> group.stream().allMatch(member -> isSameStoreByName(member, candidate)
                        && isNearbyOrLocationUnknown(member, candidate)))
                .toList();
        return looseGroups.size() == 1 ? looseGroups.get(0) : null;
    }

    // 공식 장소 없는 카드끼리 한 글자 차이: 묶음 전원이 공식 장소 없이 한 글자 차이이고 후보 묶음이 하나뿐일 때만 (애매하면 null)
    private static List<PlaceCard> findOnlySimilarSpellingGroup(List<List<PlaceCard>> groups, PlaceCard candidate) {
        if (candidate.official() != null) {
            return null;
        }
        List<List<PlaceCard>> similarGroups = groups.stream()
                .filter(group -> group.stream().allMatch(member -> member.official() == null
                        && isNearbyOrLocationUnknown(member, candidate))
                        && group.stream().anyMatch(member ->
                                matchesByName(member, candidate, SameStoreNameMatcher.Match.SIMILAR_SPELLING)))
                .toList();
        return similarGroups.size() == 1 ? similarGroups.get(0) : null;
    }

    // 같은 영상의 같은 체인 지점: 묶음 안 누군가와 체인이 같은 묶음을 모두 첫 묶음으로 합침 (없으면 null, 브랜드 이름만 있는 카드가 뒤에 와도 이어짐)
    private static List<PlaceCard> joinSameChainGroups(List<List<PlaceCard>> groups, PlaceCard candidate) {
        List<List<PlaceCard>> chainGroups = groups.stream()
                .filter(group -> group.stream().anyMatch(member -> isSameChainStore(member, candidate)))
                .toList();
        if (chainGroups.isEmpty()) {
            return null;
        }
        List<PlaceCard> firstGroup = chainGroups.get(0);
        chainGroups.stream().skip(1).forEach(otherGroup -> {
            firstGroup.addAll(otherGroup);
            groups.remove(otherGroup);
        });
        return firstGroup;
    }

    // 양쪽 다 공식 장소가 있고 음식점·쇼핑이며 이름 앞부분이 같음
    private static boolean isSameChainStore(PlaceCard first, PlaceCard second) {
        return first.official() != null && second.official() != null
                && SameStoreNameMatcher.isChainStoreCategory(first.category())
                && SameStoreNameMatcher.isChainStoreCategory(second.category())
                && matchesByName(first, second, SameStoreNameMatcher.Match.SAME_CHAIN);
    }

    private static boolean isSameStoreByName(PlaceCard first, PlaceCard second) {
        return matchesByName(first, second, SameStoreNameMatcher.Match.SAME_NAME)
                || matchesByName(first, second, SameStoreNameMatcher.Match.GENERIC_AND_BRANCH);
    }

    private static boolean matchesByName(PlaceCard first, PlaceCard second, SameStoreNameMatcher.Match expectedMatch) {
        return collectRawNames(first).stream().anyMatch(firstName -> collectRawNames(second).stream()
                .anyMatch(secondName -> SameStoreNameMatcher.match(firstName, secondName) == expectedMatch));
    }

    private static List<String> collectRawNames(PlaceCard placeCard) {
        return Stream.of(placeCard.nameOriginal(), placeCard.displayName(),
                        placeCard.official() == null ? null : placeCard.official().title())
                .filter(Objects::nonNull)
                .toList();
    }

    // 묶음 안 공식 장소와 충돌하지 않고, 묶음의 누군가와 같은 장소일 때만 합류
    private static boolean canJoinGroup(List<PlaceCard> group, PlaceCard candidate) {
        boolean hasConflict = group.stream().anyMatch(member -> isDifferentOfficialPlace(member, candidate));
        return !hasConflict && group.stream().anyMatch(member -> isSamePlace(member, candidate));
    }

    private static boolean isDifferentOfficialPlace(PlaceCard first, PlaceCard second) {
        String firstBaseId = findOfficialBaseId(first);
        String secondBaseId = findOfficialBaseId(second);
        return firstBaseId != null && secondBaseId != null && !firstBaseId.equals(secondBaseId);
    }

    private static boolean isSamePlace(PlaceCard first, PlaceCard second) {
        String firstBaseId = findOfficialBaseId(first);
        String secondBaseId = findOfficialBaseId(second);
        if (firstBaseId != null && firstBaseId.equals(secondBaseId)) {
            return true;
        }
        boolean hasCommonName = !Collections.disjoint(collectNormalizedNames(first), collectNormalizedNames(second));
        return hasCommonName && isNearbyOrLocationUnknown(first, second);
    }

    // 좌표가 한쪽이라도 없으면 거리를 알 수 없어 이름 일치만 봄
    private static boolean isNearbyOrLocationUnknown(PlaceCard first, PlaceCard second) {
        double[] firstLocation = findLocation(first);
        double[] secondLocation = findLocation(second);
        if (firstLocation == null || secondLocation == null) {
            return true;
        }
        return GeoDistanceCalculator.calculateDistanceMeters(
                        firstLocation[0], firstLocation[1], secondLocation[0], secondLocation[1])
                <= SAME_NAME_MAXIMUM_DISTANCE_METERS;
    }

    private static Set<String> collectNormalizedNames(PlaceCard placeCard) {
        return Stream.of(placeCard.displayName(), placeCard.official() == null ? null : placeCard.official().title())
                .filter(Objects::nonNull)
                .map(PlaceKeyBuilder::normalizeName)
                .filter(name -> !name.isEmpty())
                .collect(Collectors.toSet());
    }

    private static String findOfficialBaseId(PlaceCard placeCard) {
        return placeCard.official() == null ? null : placeCard.official().baseId();
    }

    // [위도, 경도] (공식 좌표 또는 위치 확인 좌표, 없으면 null)
    private static double[] findLocation(PlaceCard placeCard) {
        if (placeCard.official() != null && placeCard.official().latitude() != null
                && placeCard.official().longitude() != null) {
            return new double[] {placeCard.official().latitude(), placeCard.official().longitude()};
        }
        if (placeCard.locatedPlace() != null && placeCard.locatedPlace().latitude() != null
                && placeCard.locatedPlace().longitude() != null) {
            return new double[] {placeCard.locatedPlace().latitude(), placeCard.locatedPlace().longitude()};
        }
        return null;
    }

    // 근거 합집합 (같은 문구는 한 번만)
    private static String joinEvidence(PlaceCard keeperCard, List<PlaceCard> group) {
        Set<String> evidences = new LinkedHashSet<>();
        evidences.add(keeperCard.evidence());
        group.stream().map(PlaceCard::evidence).forEach(evidences::add);
        return evidences.stream().filter(Objects::nonNull).collect(Collectors.joining(EVIDENCE_DELIMITER));
    }
}
