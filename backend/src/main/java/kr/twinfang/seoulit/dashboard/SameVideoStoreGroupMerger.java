package kr.twinfang.seoulit.dashboard;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.PlaceMention;
import kr.twinfang.seoulit.analysis.SameStoreNameMatcher;
import kr.twinfang.seoulit.analysis.SameStoreNameMatcher.Match;
import kr.twinfang.seoulit.visitseoul.OfficialPlace;

/**
 * 같은 영상 안에서 표기만 다른 같은 가게의 묶음 합치기: 괄호 설명만 다름, 지점명 없는 이름 <-> 지점명 붙은 이름
 * 공식 장소가 서로 다른 묶음, 지점이 여러 곳일 수 있는 모호한 이름은 합치지 않음 (집계 시점 적용, 저장 값은 그대로)
 * 예외 1: 같은 영상에서 둘 다 공식 장소가 없고 한 글자만 다른 긴 이름은 한 묶음 (포스톤주·포스톤즈, 짝이 하나일 때만)
 * 예외 2: 같은 영상의 같은 체인(음식점·쇼핑, 이름 앞부분 같음)은 공식 장소(지점)가 달라도 한 묶음 (올리브영 명동거리점·명동점)
 */
final class SameVideoStoreGroupMerger {

    private SameVideoStoreGroupMerger() {
    }

    // 묶음 위치는 가장 앞선 묶음
    static Map<String, List<PlaceMention>> merge(Map<String, List<PlaceMention>> mentionsByPlaceKey) {
        List<String> placeKeys = new ArrayList<>(mentionsByPlaceKey.keySet());
        Map<String, String> rootKeyByPlaceKey = new HashMap<>();
        Map<String, Set<String>> officialBaseIdsByRootKey = new HashMap<>();
        placeKeys.forEach(placeKey -> {
            rootKeyByPlaceKey.put(placeKey, placeKey);
            officialBaseIdsByRootKey.put(placeKey, findOfficialBaseIds(mentionsByPlaceKey.get(placeKey)));
        });

        for (SameStoreEdge edge : findEdges(mentionsByPlaceKey)) {
            String firstRoot = findRoot(rootKeyByPlaceKey, edge.firstKey());
            String secondRoot = findRoot(rootKeyByPlaceKey, edge.secondKey());
            boolean isChainEdge = edge.match() == Match.SAME_CHAIN;
            if (firstRoot.equals(secondRoot) || (!isChainEdge && hasOfficialConflict(
                    officialBaseIdsByRootKey.get(firstRoot), officialBaseIdsByRootKey.get(secondRoot)))) {
                continue;
            }
            // 앞선 묶음이 대표
            boolean isFirstEarlier = placeKeys.indexOf(firstRoot) < placeKeys.indexOf(secondRoot);
            String keeperRoot = isFirstEarlier ? firstRoot : secondRoot;
            String mergedRoot = isFirstEarlier ? secondRoot : firstRoot;
            rootKeyByPlaceKey.put(mergedRoot, keeperRoot);
            officialBaseIdsByRootKey.get(keeperRoot).addAll(officialBaseIdsByRootKey.get(mergedRoot));
        }

        Map<String, List<PlaceMention>> mergedMentionsByPlaceKey = new LinkedHashMap<>();
        placeKeys.forEach(placeKey -> mergedMentionsByPlaceKey
                .computeIfAbsent(findRoot(rootKeyByPlaceKey, placeKey), key -> new ArrayList<>())
                .addAll(mentionsByPlaceKey.get(placeKey)));
        return mergedMentionsByPlaceKey;
    }

    private record SameStoreEdge(String firstKey, String secondKey, Match match) {
    }

    // 같은 영상 안, 묶음이 다른 언급 쌍 중 같은 가게로 보이는 것
    private static List<SameStoreEdge> findEdges(Map<String, List<PlaceMention>> mentionsByPlaceKey) {
        Map<Long, List<KeyedMention>> mentionsByVideoId = new LinkedHashMap<>();
        mentionsByPlaceKey.forEach((placeKey, mentions) -> mentions.forEach(mention -> mentionsByVideoId
                .computeIfAbsent(mention.getAnalysis().getVideo().getId(), id -> new ArrayList<>())
                .add(new KeyedMention(placeKey, mention))));

        List<SameStoreEdge> edges = new ArrayList<>();
        mentionsByVideoId.values().forEach(videoMentions -> edges.addAll(findEdgesInVideo(videoMentions)));
        // 이름이 같은 쌍 > 지점명 유무 > 같은 체인 순으로 합침 (확실한 것부터)
        edges.sort(Comparator.comparing(SameStoreEdge::match));
        return edges;
    }

    private record KeyedMention(String placeKey, PlaceMention mention) {
    }

    private static List<SameStoreEdge> findEdgesInVideo(List<KeyedMention> videoMentions) {
        List<SameStoreEdge> edges = new ArrayList<>();
        // 언급별로 짝이 되는 다른 묶음 (지점명 없는 이름이 둘 이상의 묶음과 짝이면 모호)
        Map<KeyedMention, Set<String>> partnerKeysByMention = new HashMap<>();
        for (int first = 0; first < videoMentions.size(); first++) {
            for (int second = first + 1; second < videoMentions.size(); second++) {
                KeyedMention firstMention = videoMentions.get(first);
                KeyedMention secondMention = videoMentions.get(second);
                if (firstMention.placeKey().equals(secondMention.placeKey())) {
                    continue;
                }
                Match match = matchMentions(firstMention.mention(), secondMention.mention());
                if (match == Match.NONE) {
                    continue;
                }
                edges.add(new SameStoreEdge(firstMention.placeKey(), secondMention.placeKey(), match));
                if (match == Match.SAME_CHAIN) {
                    continue;
                }
                partnerKeysByMention.computeIfAbsent(firstMention, key -> new HashSet<>()).add(secondMention.placeKey());
                partnerKeysByMention.computeIfAbsent(secondMention, key -> new HashSet<>()).add(firstMention.placeKey());
            }
        }
        // 모호한 짝(GENERIC_AND_BRANCH, SIMILAR_SPELLING)은 어느 쪽이든 짝이 하나뿐일 때만 인정 (같은 이름, 같은 체인은 그대로)
        return edges.stream()
                .filter(edge -> (edge.match() != Match.GENERIC_AND_BRANCH && edge.match() != Match.SIMILAR_SPELLING)
                        || isUnambiguous(edge, videoMentions, partnerKeysByMention))
                .toList();
    }

    private static boolean isUnambiguous(
            SameStoreEdge edge, List<KeyedMention> videoMentions, Map<KeyedMention, Set<String>> partnerKeysByMention) {
        return videoMentions.stream()
                .filter(keyedMention -> keyedMention.placeKey().equals(edge.firstKey())
                        || keyedMention.placeKey().equals(edge.secondKey()))
                .filter(keyedMention -> partnerKeysByMention.containsKey(keyedMention))
                .allMatch(keyedMention -> partnerKeysByMention.get(keyedMention).size() <= 1);
    }

    // 이름 3종(한국어, 영어, 원문)을 서로 비교한 가장 강한 결과 (같은 이름 > 지점명 유무 > 같은 체인)
    private static Match matchMentions(PlaceMention first, PlaceMention second) {
        Match bestMatch = Match.NONE;
        for (String firstName : listNames(first)) {
            for (String secondName : listNames(second)) {
                Match match = SameStoreNameMatcher.match(firstName, secondName);
                if (match == Match.SAME_NAME) {
                    return Match.SAME_NAME;
                }
                if (match == Match.GENERIC_AND_BRANCH
                        || (match == Match.SAME_CHAIN && bestMatch == Match.NONE && isChainStorePair(first, second))) {
                    bestMatch = match;
                }
                if (match == Match.SIMILAR_SPELLING && bestMatch == Match.NONE && isBothWithoutOfficialPlace(first, second)) {
                    bestMatch = match;
                }
            }
        }
        return bestMatch;
    }

    // 한 글자 차이 인정 조건: 양쪽 다 공식 장소가 없음 (공식 장소가 있으면 공식 id로 판단)
    private static boolean isBothWithoutOfficialPlace(PlaceMention first, PlaceMention second) {
        return first.getOfficialPlace() == null && second.getOfficialPlace() == null;
    }

    // 같은 체인 인정 조건: 양쪽 다 공식 장소(지점)가 있고 음식점·쇼핑 (명소 이름의 앞부분 일치는 체인이 아님)
    private static boolean isChainStorePair(PlaceMention first, PlaceMention second) {
        return first.getOfficialPlace() != null && second.getOfficialPlace() != null
                && SameStoreNameMatcher.isChainStoreCategory(first.getCategory())
                && SameStoreNameMatcher.isChainStoreCategory(second.getCategory());
    }

    private static List<String> listNames(PlaceMention mention) {
        return Stream.of(mention.getNameKo(), mention.getNameEn(), mention.getNameOriginal())
                .filter(Objects::nonNull)
                .toList();
    }

    private static Set<String> findOfficialBaseIds(List<PlaceMention> mentions) {
        return mentions.stream()
                .map(PlaceMention::getOfficialPlace)
                .filter(Objects::nonNull)
                .map(OfficialPlace::getBaseId)
                .collect(Collectors.toCollection(HashSet::new));
    }

    // 양쪽 모두 공식 장소가 있는데 하나도 겹치지 않으면 다른 가게
    private static boolean hasOfficialConflict(Set<String> firstBaseIds, Set<String> secondBaseIds) {
        return !firstBaseIds.isEmpty() && !secondBaseIds.isEmpty()
                && Collections.disjoint(firstBaseIds, secondBaseIds);
    }

    private static String findRoot(Map<String, String> rootKeyByPlaceKey, String placeKey) {
        String root = placeKey;
        while (!rootKeyByPlaceKey.get(root).equals(root)) {
            root = rootKeyByPlaceKey.get(root);
        }
        return root;
    }
}
