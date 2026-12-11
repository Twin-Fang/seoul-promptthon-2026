package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 브리핑 요약 입력(digest) JSON: 기간, 쇼츠 수, 할 일 종류별 건수, 영상 많은 장소, 언어별 영상 합계, 떠오르는 지역, 새 소식
 * 같은 장소는 한 번만(할 일 종류 합침), 외부에서 온 이름·제목은 태그·URL 제거 후 길이 제한
 */
@Component
@RequiredArgsConstructor
public class OperatorBriefingDigestBuilder {

    private static final int MAXIMUM_TOP_PLACE_COUNT = 6;
    private static final int MAXIMUM_RISING_AREA_COUNT = 5;
    private static final int MAXIMUM_UPDATE_COUNT = 10;
    private static final int MAXIMUM_EXTERNAL_TEXT_LENGTH = 100;
    private static final String KIND_NEW_CONTENT = "새로 만들 콘텐츠";
    private static final String KIND_VERIFY = "확인 필요";
    private static final String KIND_TRANSLATE = "번역 보강";
    private static final String KIND_OUTDATED = "정보 오래됨";

    private final ObjectMapper objectMapper;

    /**
     * 3가지 조회 결과 > digest JSON (할 일·떠오르는 지역·새 소식이 모두 비어 있으면 빈 값)
     */
    public Optional<String> build(TodoResponse todos, AreaResponse areas, UpdateResponse updates) {
        Map<String, MergedPlace> placeByKey = mergePlaces(todos);
        List<TrendArea> risingAreas = selectRisingAreas(areas);
        List<VisitSeoulUpdate> recentUpdates = selectUpdates(updates);
        if (placeByKey.isEmpty() && risingAreas.isEmpty() && recentUpdates.isEmpty()) {
            return Optional.empty();
        }
        Map<String, Object> digest = new LinkedHashMap<>();
        digest.put("period", todos.periodStart() + " ~ " + todos.periodEnd());
        digest.put("analyzedShortsCount", todos.totalVideoCount());
        digest.put("todoCountByKind", countTodosByKind(todos));
        digest.put("topPlaces", placeByKey.values().stream()
                .sorted(TOP_PLACE_ORDER)
                .limit(MAXIMUM_TOP_PLACE_COUNT)
                .map(this::toPlaceRow)
                .toList());
        digest.put("videoCountByLanguage", sumVideoCountByLanguage(placeByKey));
        digest.put("risingAreas", risingAreas.stream().map(this::toAreaRow).toList());
        digest.put("updates", recentUpdates.stream().map(this::toUpdateRow).toList());
        try {
            return Optional.of(objectMapper.writeValueAsString(digest));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize briefing digest", exception);
        }
    }

    /** 장소 1곳: 첫 목록의 항목 + 들어 있는 할 일 종류 + 부족한 언어(합집합) */
    private static final class MergedPlace {
        private final TodoItem item;
        private final Set<String> todoKinds = new LinkedHashSet<>();
        private final Set<String> missingLanguages = new LinkedHashSet<>();
        private String lastUpdatedOn;

        private MergedPlace(TodoItem item) {
            this.item = item;
        }
    }

    // 할 일 화면과 같은 순서: 영상 많은 순, 같으면 조회수 순 (조회수 높은 영상 1개가 맨 앞에 오지 않게)
    private static final Comparator<MergedPlace> TOP_PLACE_ORDER =
            Comparator.comparingInt((MergedPlace place) -> place.item.videoCount())
                    .thenComparingLong(place -> place.item.viewCount())
                    .reversed();

    // 할 일 4목록 > 장소별 1건 (목록 순서: 새 콘텐츠, 확인, 번역, 오래됨)
    private Map<String, MergedPlace> mergePlaces(TodoResponse todos) {
        Map<String, MergedPlace> placeByKey = new LinkedHashMap<>();
        addPlaces(placeByKey, todos.newContent(), KIND_NEW_CONTENT);
        addPlaces(placeByKey, todos.verify(), KIND_VERIFY);
        addPlaces(placeByKey, todos.translate(), KIND_TRANSLATE);
        addPlaces(placeByKey, todos.outdated(), KIND_OUTDATED);
        return placeByKey;
    }

    private void addPlaces(Map<String, MergedPlace> placeByKey, List<TodoItem> items, String kindName) {
        for (TodoItem item : items) {
            MergedPlace place = placeByKey.computeIfAbsent(item.placeKey(), key -> new MergedPlace(item));
            place.todoKinds.add(kindName);
            if (item.missingLanguages() != null) {
                item.missingLanguages().forEach(code -> place.missingLanguages.add(KoreanCodeLabels.toLanguageName(code)));
            }
            if (place.lastUpdatedOn == null) {
                place.lastUpdatedOn = item.lastUpdatedOn();
            }
        }
    }

    private Map<String, Integer> countTodosByKind(TodoResponse todos) {
        Map<String, Integer> countByKind = new LinkedHashMap<>();
        countByKind.put(KIND_NEW_CONTENT, todos.newContent().size());
        countByKind.put(KIND_VERIFY, todos.verify().size());
        countByKind.put(KIND_TRANSLATE, todos.translate().size());
        countByKind.put(KIND_OUTDATED, todos.outdated().size());
        return countByKind;
    }

    // 상위 6곳이 아니라 병합된 전체 장소의 언어별 영상 수 합계
    private Map<String, Integer> sumVideoCountByLanguage(Map<String, MergedPlace> placeByKey) {
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        for (MergedPlace place : placeByKey.values()) {
            if (place.item.videoCountByLanguage() == null) {
                continue;
            }
            place.item.videoCountByLanguage().forEach((languageCode, videoCount) ->
                    videoCountByLanguage.merge(KoreanCodeLabels.toLanguageName(languageCode), videoCount, Integer::sum));
        }
        return videoCountByLanguage;
    }

    private Map<String, Object> toPlaceRow(MergedPlace place) {
        Map<String, Object> placeRow = new LinkedHashMap<>();
        placeRow.put("name", cleanExternalText(place.item.displayName()));
        placeRow.put("neighborhood", cleanExternalText(place.item.areaHint()));
        placeRow.put("viewCount", place.item.viewCount());
        placeRow.put("videoCount", place.item.videoCount());
        placeRow.put("todoKinds", place.todoKinds);
        placeRow.put("missingLanguages", place.missingLanguages);
        placeRow.put("lastUpdatedOn", place.lastUpdatedOn == null ? "" : place.lastUpdatedOn);
        return placeRow;
    }

    private List<TrendArea> selectRisingAreas(AreaResponse areas) {
        if (!areas.isAvailable()) {
            return List.of();
        }
        return areas.areas().stream()
                .filter(TrendArea::isRising)
                .sorted(Comparator.comparingDouble(TrendArea::multiple).reversed())
                .limit(MAXIMUM_RISING_AREA_COUNT)
                .toList();
    }

    private Map<String, Object> toAreaRow(TrendArea area) {
        Map<String, Object> areaRow = new LinkedHashMap<>();
        areaRow.put("name", cleanExternalText(area.name()));
        areaRow.put("recentVideoCount", area.recentVideoCount());
        areaRow.put("previousVideoCount", area.previousVideoCount());
        areaRow.put("multiple", roundToOneDecimal(area.multiple()));
        areaRow.put("videoCount", area.videoCount());
        return areaRow;
    }

    private List<VisitSeoulUpdate> selectUpdates(UpdateResponse updates) {
        if (!updates.isAvailable()) {
            return List.of();
        }
        return updates.updates().stream()
                .filter(update -> update.title() != null && !update.title().isBlank())
                .limit(MAXIMUM_UPDATE_COUNT)
                .toList();
    }

    private Map<String, Object> toUpdateRow(VisitSeoulUpdate update) {
        Map<String, Object> updateRow = new LinkedHashMap<>();
        updateRow.put("kind", toUpdateKindName(update.type()));
        updateRow.put("title", cleanExternalText(update.title()));
        updateRow.put("occurredAt", update.occurredAt() == null ? "" : update.occurredAt());
        return updateRow;
    }

    // PUBLISH, UPDATE, UNPUBLISH > 한국어 (모르는 값은 그대로)
    private String toUpdateKindName(String type) {
        return switch (type == null ? "" : type) {
            case "PUBLISH" -> "새로 등록";
            case "UPDATE" -> "수정";
            case "UNPUBLISH" -> "게시 중단";
            default -> cleanExternalText(type);
        };
    }

    private String cleanExternalText(String externalText) {
        return OutputTextCleaner.clean(externalText, MAXIMUM_EXTERNAL_TEXT_LENGTH);
    }

    private double roundToOneDecimal(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
