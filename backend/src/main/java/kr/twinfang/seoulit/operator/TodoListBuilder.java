package kr.twinfang.seoulit.operator;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.analysis.PlaceKeyBuilder;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.NeighborhoodKoreanNames;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Existence;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoLists;
import org.springframework.stereotype.Component;

/**
 * 장소 > 할 일 4목록 분류 (목록 안의 순서는 받은 장소 순서)
 * 공식 장소에 연결된 곳(officialContentId 있음)은 실재가 확인된 것으로 봄
 * 조회하지 못한 곳은 "비짓서울에 없음"이나 "실재 확인 못 함"으로 보지 않고 수만 셈
 */
@Component
public class TodoListBuilder {

    private static final String NEW_CONTENT_REASON =
            "영상 %d개에 나왔고 실제로 있는 곳으로 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.";
    private static final String VERIFY_REASON =
            "영상 %d개에 나왔지만 관광 데이터, 음식점 인허가, 지도에서 이 이름을 확인하지 못했습니다.";
    private static final String TRANSLATE_REASON = "영상 %d개에 나온 곳인데 비짓서울에 %s판이 없습니다.";
    private static final String OUTDATED_REASON = "영상 %d개에 나오는데 비짓서울 정보가 %s에 마지막으로 수정됐습니다.";
    // 비짓서울에 올라온 것으로 보는 새 소식 종류 (UNPUBLISH 제외)
    private static final Set<String> REGISTERED_UPDATE_TYPES = Set.of("PUBLISH", "UPDATE");

    /**
     * checks: placeKey별 비짓서울 조회 결과 (조회 도구를 못 쓰면 빈 값)
     * existence: placeKey별 실재 확인 결과 (없는 key는 조회 못 함)
     */
    public TodoLists build(
            List<OperatorPlace> places,
            Optional<Map<String, VisitSeoulCheck>> checks,
            Map<String, Existence> existence,
            List<VisitSeoulUpdate> updates) {
        Map<String, VisitSeoulCheck> checkByKey = checks.orElseGet(Map::of);
        Set<String> registeredNames = findRegisteredNames(updates);
        List<OperatorPlace> foundPlaces = places.stream()
                .filter(place -> checkByKey.containsKey(place.placeKey()) && checkByKey.get(place.placeKey()).isFound())
                .toList();
        List<OperatorPlace> notFoundPlaces = places.stream()
                .filter(place -> checkByKey.containsKey(place.placeKey()) && !checkByKey.get(place.placeKey()).isFound())
                .toList();
        // 비짓서울 조회 도구를 못 쓰면 실제 존재 확인만으로 "검증 필요"를 고름
        List<OperatorPlace> verifyCandidates = checks.isPresent() ? notFoundPlaces : places;

        List<TodoItem> newContent = filterByExistence(notFoundPlaces, existence, Existence.CONFIRMED).stream()
                .map(place -> toItem(place, checkByKey.get(place.placeKey()),
                        NEW_CONTENT_REASON.formatted(place.videoCount()), registeredNames))
                .toList();
        List<TodoItem> verify = filterByExistence(verifyCandidates, existence, Existence.UNCONFIRMED).stream()
                .map(place -> toItem(place, checkByKey.get(place.placeKey()),
                        VERIFY_REASON.formatted(place.videoCount()), registeredNames))
                .toList();
        List<TodoItem> translate = foundPlaces.stream()
                .filter(place -> !checkByKey.get(place.placeKey()).missingLanguages().isEmpty())
                .map(place -> toTranslateItem(place, checkByKey.get(place.placeKey()), registeredNames))
                .toList();
        // 수정일을 모르면 이유를 쓸 수 없어 뺌
        List<TodoItem> outdated = foundPlaces.stream()
                .filter(place -> checkByKey.get(place.placeKey()).isOutdated()
                        && checkByKey.get(place.placeKey()).lastUpdatedOn() != null)
                .map(place -> toOutdatedItem(place, checkByKey.get(place.placeKey()), registeredNames))
                .toList();

        // 비짓서울 조회에서 빠진 곳(묶음 실패) + 실재를 조회하지 못해 빠진 곳
        long missingCheckCount = checks.isPresent()
                ? places.stream().filter(place -> !checkByKey.containsKey(place.placeKey())).count()
                : 0;
        int unknownExistenceCount =
                filterByExistence(verifyCandidates, existence, Existence.UNAVAILABLE).size();
        int uncheckedPlaceCount = Math.toIntExact(missingCheckCount) + unknownExistenceCount;
        return new TodoLists(newContent, verify, translate, outdated, uncheckedPlaceCount);
    }

    // 공식 장소에 연결된 곳은 조회 결과와 관계없이 CONFIRMED
    private List<OperatorPlace> filterByExistence(
            List<OperatorPlace> places, Map<String, Existence> existence, Existence wanted) {
        return places.stream()
                .filter(place -> findExistence(place, existence) == wanted)
                .toList();
    }

    private Existence findExistence(OperatorPlace place, Map<String, Existence> existence) {
        return place.officialContentId() != null
                ? Existence.CONFIRMED
                : existence.getOrDefault(place.placeKey(), Existence.UNAVAILABLE);
    }

    private TodoItem toTranslateItem(OperatorPlace place, VisitSeoulCheck check, Set<String> registeredNames) {
        String languageNames = check.missingLanguages().stream()
                .map(KoreanCodeLabels::toLanguageName)
                .collect(Collectors.joining(", "));
        return toItem(place, check, TRANSLATE_REASON.formatted(place.videoCount(), languageNames), registeredNames);
    }

    private TodoItem toOutdatedItem(OperatorPlace place, VisitSeoulCheck check, Set<String> registeredNames) {
        String reason = OUTDATED_REASON.formatted(place.videoCount(), check.lastUpdatedOn());
        return toItem(place, check, reason, registeredNames);
    }

    // check는 비짓서울 조회 도구를 못 쓰면 null
    private TodoItem toItem(OperatorPlace place, VisitSeoulCheck check, String why, Set<String> registeredNames) {
        return new TodoItem(
                place.placeKey(),
                place.displayName(),
                place.names(),
                place.category(),
                NeighborhoodKoreanNames.toDisplayName(place.areaHint(), place.areaHintKo()),
                place.viewCount(),
                place.videoCount(),
                place.videoCountByLanguage(),
                why,
                check == null ? List.of() : check.missingLanguages(),
                check == null ? null : check.lastUpdatedOn(),
                check == null ? null : check.url(),
                place.names().stream().map(PlaceKeyBuilder::normalizeName).anyMatch(registeredNames::contains),
                place.videos());
    }

    /**
     * 비짓서울 새 소식 > 등록된 곳의 정규화한 이름 (PUBLISH, UPDATE만)
     */
    public Set<String> findRegisteredNames(List<VisitSeoulUpdate> updates) {
        return updates.stream()
                .filter(update -> update.type() != null && REGISTERED_UPDATE_TYPES.contains(update.type()))
                .map(VisitSeoulUpdate::title)
                .filter(Objects::nonNull)
                .map(PlaceKeyBuilder::normalizeName)
                .filter(title -> !title.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }
}
