package kr.twinfang.seoulit.operator;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import kr.twinfang.seoulit.common.ContentLanguageCodes;
import kr.twinfang.seoulit.common.KoreanCodeLabels;
import kr.twinfang.seoulit.common.OutputTextCleaner;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorPlace.OperatorVideo;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaPlace;
import kr.twinfang.seoulit.operator.OperatorResponses.AreaResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import kr.twinfang.seoulit.operator.OperatorResponses.TrendArea;
import kr.twinfang.seoulit.operator.OperatorResponses.UpdateResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 브리핑 요약 입력(digest) JSON: 기간, 쇼츠 수, 할 일 종류별 건수, 많이 나온 장소, 언어별 영상 수(중복 없음), 뜨는 지역(급상승·새로 등장), 새 소식
 * 많이 나온 장소는 지역별 장소 목록 기준(같은 placeKey는 한 번), 외부에서 온 이름·제목은 태그·URL 제거 후 길이 제한
 */
@Component
@RequiredArgsConstructor
public class OperatorBriefingDigestBuilder {

    private static final int MAXIMUM_POPULAR_PLACE_COUNT = 6;
    private static final int MAXIMUM_TRENDING_AREA_COUNT = 5;
    private static final int MAXIMUM_UPDATE_COUNT = 10;
    private static final int MAXIMUM_EXTERNAL_TEXT_LENGTH = 100;
    // 많이 나온 장소의 집계 기간 (지역 자료가 없으면 할 일 목록 기준)
    private static final String POPULAR_PLACES_PERIOD_AREAS = "최근 8주";
    private static final String POPULAR_PLACES_PERIOD_TODOS = "최근 3개월, 할 일 목록에 있는 장소만";
    // 뜨는 지역의 비교 기간 (문장에 쓰는 "4주"가 근거 있는 숫자로 통과하도록 자료에 포함)
    private static final String TRENDING_AREAS_PERIOD = "최근 4주와 이전 4주 비교";
    // 영상 언어를 모를 때 쓰는 코드 (OperatorPlaceCollector 와 같은 값)
    private static final String UNKNOWN_LANGUAGE = "unknown";
    // 새로 등장 지역의 최근 4주 최소 영상 수 (frontend areaDisplay.ts NEWLY_APPEARED_MINIMUM_VIDEO_COUNT 와 같은 값, 화면 카드와 숫자를 맞춤)
    private static final int NEWLY_APPEARED_MINIMUM_RECENT_VIDEO_COUNT = 3;
    private static final String TREND_RISING = "급상승";
    private static final String TREND_NEWLY_APPEARED = "새로 등장";
    private static final String KIND_NEW_CONTENT = "새로 만들 콘텐츠";
    private static final String KIND_VERIFY = "장소 확인 필요";
    private static final String KIND_TRANSLATE = "번역 보강";
    private static final String KIND_OUTDATED = "정보 오래됨";

    private final ObjectMapper objectMapper;

    /**
     * 3가지 조회 결과 > digest JSON (할 일·떠오르는 지역·새 소식이 모두 비어 있으면 빈 값)
     */
    public Optional<String> build(TodoResponse todos, AreaResponse areas, UpdateResponse updates) {
        Map<String, MergedPlace> placeByKey = mergePlaces(todos);
        List<TrendingAreaRow> trendingAreas = selectTrendingAreas(areas);
        List<PopularPlaceRow> popularPlaces = selectPopularPlaces(areas, placeByKey);
        List<VisitSeoulUpdate> recentUpdates = selectUpdates(updates);
        if (placeByKey.isEmpty() && trendingAreas.isEmpty() && recentUpdates.isEmpty()) {
            return Optional.empty();
        }
        Map<String, Object> digest = new LinkedHashMap<>();
        digest.put("period", todos.periodStart() + " ~ " + todos.periodEnd());
        digest.put("analyzedShortsCount", todos.totalVideoCount());
        digest.put("todoCountByKind", countTodosByKind(todos));
        digest.put("popularPlacesPeriod", popularPlaces.isEmpty() || popularPlaces.get(0).isFromAreas()
                ? POPULAR_PLACES_PERIOD_AREAS : POPULAR_PLACES_PERIOD_TODOS);
        digest.put("popularPlaces", popularPlaces.stream().map(this::toPlaceRow).toList());
        digest.put("videoCountByLanguage", sumVideoCountByLanguage(placeByKey));
        digest.put("isAreaDataAvailable", areas.isAvailable());
        digest.put("trendingAreasPeriod", TRENDING_AREAS_PERIOD);
        digest.put("trendingAreas", trendingAreas.stream().map(this::toAreaRow).toList());
        digest.put("updates", recentUpdates.stream().map(this::toUpdateRow).toList());
        try {
            return Optional.of(objectMapper.writeValueAsString(digest));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize briefing digest", exception);
        }
    }

    /**
     * digest JSON > 뜨는 지역이 1곳 이상 있는지 (없으면 브리핑에서 그 소제목을 뺌)
     */
    public boolean hasTrendingAreas(String digestJson) {
        return !readDigest(digestJson).path("trendingAreas").isEmpty();
    }

    /**
     * digest JSON 문자열 > 트리
     */
    JsonNode readDigest(String digestJson) {
        try {
            return objectMapper.readTree(digestJson);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to read briefing digest", exception);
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

    // 많이 나온 장소 1곳: 영상 수·조회수는 isFromAreas 면 최근 8주, 아니면 할 일 목록의 값
    private record PopularPlaceRow(
            String name, String neighborhood, int videoCount, long viewCount, MergedPlace todoPlace, boolean isFromAreas) {
    }

    // 뜨는 지역 1곳: 급상승(이전 4주 대비 크게 증가) 또는 새로 등장(이전 4주 0 > 최근 4주 3 이상)
    private record TrendingAreaRow(TrendArea area, String trend) {
    }

    // 영상 많은 순, 같으면 조회수 순 (조회수 높은 영상 1개가 맨 앞에 오지 않게)
    private static final Comparator<PopularPlaceRow> POPULAR_PLACE_ORDER =
            Comparator.comparingInt(PopularPlaceRow::videoCount)
                    .thenComparingLong(PopularPlaceRow::viewCount)
                    .reversed();

    // 지역별 장소 목록 > 같은 placeKey 1건으로 합쳐 영상 많은 순 (지역 자료가 없으면 할 일 장소 기준)
    private List<PopularPlaceRow> selectPopularPlaces(AreaResponse areas, Map<String, MergedPlace> placeByKey) {
        Map<String, PopularPlaceRow> rowByPlaceKey = new LinkedHashMap<>();
        if (areas.isAvailable()) {
            for (TrendArea area : areas.areas()) {
                for (AreaPlace place : area.places()) {
                    rowByPlaceKey.putIfAbsent(place.placeKey(), new PopularPlaceRow(
                            place.displayName(), area.name(), place.videoCount(), place.viewCount(),
                            placeByKey.get(place.placeKey()), true));
                }
            }
        }
        if (rowByPlaceKey.isEmpty()) {
            placeByKey.forEach((placeKey, place) -> rowByPlaceKey.put(placeKey, new PopularPlaceRow(
                    place.item.displayName(), place.item.areaHint(), place.item.videoCount(), place.item.viewCount(),
                    place, false)));
        }
        return rowByPlaceKey.values().stream().sorted(POPULAR_PLACE_ORDER).limit(MAXIMUM_POPULAR_PLACE_COUNT).toList();
    }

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

    // 병합된 전체 장소의 언어별 영상 수 (한 영상이 여러 장소에 나와도 1번, 장소별 영상 수를 더하지 않음)
    private Map<String, Integer> sumVideoCountByLanguage(Map<String, MergedPlace> placeByKey) {
        Map<Long, String> languageNameByVideoId = new LinkedHashMap<>();
        Map<String, Integer> videoCountByLanguage = new LinkedHashMap<>();
        for (MergedPlace place : placeByKey.values()) {
            for (OperatorVideo video : place.item.videos()) {
                String languageName = KoreanCodeLabels.toLanguageName(
                        video.language() == null || video.language().isBlank()
                                ? UNKNOWN_LANGUAGE
                                : ContentLanguageCodes.toGroupingCode(video.language()));
                // 영상 ID를 모르는 영상은 중복을 가릴 수 없어 그대로 셈
                if (video.videoId() == null || languageNameByVideoId.putIfAbsent(video.videoId(), languageName) == null) {
                    videoCountByLanguage.merge(languageName, 1, Integer::sum);
                }
            }
        }
        return videoCountByLanguage;
    }

    private Map<String, Object> toPlaceRow(PopularPlaceRow place) {
        MergedPlace todoPlace = place.todoPlace();
        Map<String, Object> placeRow = new LinkedHashMap<>();
        placeRow.put("name", cleanExternalText(place.name()));
        placeRow.put("neighborhood", cleanExternalText(place.neighborhood()));
        placeRow.put("viewCount", place.viewCount());
        placeRow.put("videoCount", place.videoCount());
        placeRow.put("todoKinds", todoPlace == null ? Set.of() : todoPlace.todoKinds);
        placeRow.put("missingLanguages", todoPlace == null ? Set.of() : todoPlace.missingLanguages);
        placeRow.put("lastUpdatedOn", todoPlace == null || todoPlace.lastUpdatedOn == null ? "" : todoPlace.lastUpdatedOn);
        return placeRow;
    }

    // 급상승(배수 높은 순) 먼저, 이어서 새로 등장(최근 영상 많은 순), 합쳐서 최대 5곳
    private List<TrendingAreaRow> selectTrendingAreas(AreaResponse areas) {
        if (!areas.isAvailable()) {
            return List.of();
        }
        Stream<TrendingAreaRow> risingRows = areas.areas().stream()
                .filter(TrendArea::isRising)
                .sorted(Comparator.comparingDouble(TrendArea::multiple).reversed())
                .map(area -> new TrendingAreaRow(area, TREND_RISING));
        Stream<TrendingAreaRow> newlyAppearedRows = areas.areas().stream()
                .filter(area -> !area.isRising() && area.previousVideoCount() == 0
                        && area.recentVideoCount() >= NEWLY_APPEARED_MINIMUM_RECENT_VIDEO_COUNT)
                .sorted(Comparator.comparingInt(TrendArea::recentVideoCount).reversed()
                        .thenComparing(Comparator.comparingInt(TrendArea::videoCount).reversed()))
                .map(area -> new TrendingAreaRow(area, TREND_NEWLY_APPEARED));
        return Stream.concat(risingRows, newlyAppearedRows).limit(MAXIMUM_TRENDING_AREA_COUNT).toList();
    }

    private Map<String, Object> toAreaRow(TrendingAreaRow row) {
        TrendArea area = row.area();
        Map<String, Object> areaRow = new LinkedHashMap<>();
        areaRow.put("name", cleanExternalText(area.name()));
        areaRow.put("trend", row.trend());
        areaRow.put("recentVideoCount", area.recentVideoCount());
        areaRow.put("previousVideoCount", area.previousVideoCount());
        // 새로 등장은 이전이 0이라 배수가 의미 없음
        if (TREND_RISING.equals(row.trend())) {
            areaRow.put("multiple", roundToOneDecimal(area.multiple()));
        }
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
