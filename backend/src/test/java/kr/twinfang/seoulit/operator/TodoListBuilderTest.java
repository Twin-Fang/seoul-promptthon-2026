package kr.twinfang.seoulit.operator;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Existence;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoLists;
import org.junit.jupiter.api.Test;

// 할 일 분류 검사
class TodoListBuilderTest {

    private static final String PLACE_KEY = "name:감꽃당";
    private static final String OFFICIAL_CONTENT_ID = "000123";
    private static final VisitSeoulCheck NOT_FOUND = new VisitSeoulCheck(false, null, List.of(), null, false);
    private static final VisitSeoulCheck FOUND_BUT_LACKING = new VisitSeoulCheck(
            true, "https://visitseoul.example/place", List.of("ja", "ms"), "2024-03-01", true);

    private final TodoListBuilder todoListBuilder = new TodoListBuilder();

    @Test
    void putsConfirmedPlaceMissingFromVisitSeoulIntoNewContent() {
        TodoLists lists = build(createPlace(null), NOT_FOUND, Existence.CONFIRMED);

        assertThat(lists.newContent()).singleElement().extracting(TodoItem::why)
                .isEqualTo("영상 2개에 나왔고 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.");
        assertThat(lists.verify()).isEmpty();
        assertThat(lists.uncheckedPlaceCount()).isZero();
    }

    @Test
    void treatsLinkedOfficialPlaceAsConfirmedEvenIfExistenceSaysUnconfirmed() {
        TodoLists lists = build(createPlace(OFFICIAL_CONTENT_ID), NOT_FOUND, Existence.UNCONFIRMED);

        assertThat(lists.newContent()).hasSize(1);
        assertThat(lists.verify()).isEmpty();
    }

    @Test
    void doesNotTreatOfficialKeyWithoutContentIdAsLinked() {
        OperatorPlace place = createPlace("official:" + OFFICIAL_CONTENT_ID, null);

        TodoLists lists = todoListBuilder.build(
                List.of(place),
                Optional.of(Map.of(place.placeKey(), NOT_FOUND)),
                Map.of(place.placeKey(), Existence.UNCONFIRMED),
                List.of());

        assertThat(lists.newContent()).isEmpty();
        assertThat(lists.verify()).hasSize(1);
    }

    @Test
    void putsUnconfirmedPlaceIntoVerify() {
        TodoLists lists = build(createPlace(null), NOT_FOUND, Existence.UNCONFIRMED);

        assertThat(lists.verify()).singleElement().extracting(TodoItem::why)
                .isEqualTo("영상 2개에 나왔지만 관광 데이터, 음식점 인허가, 지도에서 이 이름을 확인하지 못했습니다.");
        assertThat(lists.newContent()).isEmpty();
    }

    @Test
    void putsFoundPlaceIntoTranslateAndOutdated() {
        TodoLists lists = build(createPlace(null), FOUND_BUT_LACKING, Existence.UNAVAILABLE);

        assertThat(lists.translate()).singleElement().satisfies(item -> {
            assertThat(item.why()).isEqualTo("영상 2개에 나온 곳인데 비짓서울에 일본어, 말레이어판이 없습니다.");
            assertThat(item.missingLanguages()).containsExactly("ja", "ms");
            assertThat(item.visitSeoulUrl()).isEqualTo("https://visitseoul.example/place");
        });
        assertThat(lists.outdated()).singleElement().satisfies(item -> {
            assertThat(item.why()).isEqualTo("영상 2개에 나오는데 비짓서울 정보가 2024-03-01에 마지막으로 수정됐습니다.");
            assertThat(item.lastUpdatedOn()).isEqualTo("2024-03-01");
        });
        assertThat(lists.newContent()).isEmpty();
        assertThat(lists.verify()).isEmpty();
        assertThat(lists.uncheckedPlaceCount()).isZero();
    }

    @Test
    void showsOnlyVerifyWhenVisitSeoulCheckIsUnavailable() {
        OperatorPlace unconfirmed = createPlace("name:unconfirmed", null);
        OperatorPlace confirmed = createPlace("name:confirmed", null);
        OperatorPlace linked = createPlace("official:" + OFFICIAL_CONTENT_ID, OFFICIAL_CONTENT_ID);

        TodoLists lists = todoListBuilder.build(
                List.of(unconfirmed, confirmed, linked),
                Optional.empty(),
                Map.of(
                        unconfirmed.placeKey(), Existence.UNCONFIRMED,
                        confirmed.placeKey(), Existence.CONFIRMED,
                        linked.placeKey(), Existence.UNCONFIRMED),
                List.of());

        assertThat(lists.newContent()).isEmpty();
        assertThat(lists.translate()).isEmpty();
        assertThat(lists.outdated()).isEmpty();
        assertThat(lists.verify()).singleElement().extracting(TodoItem::placeKey).isEqualTo("name:unconfirmed");
        assertThat(lists.uncheckedPlaceCount()).isZero();
    }

    @Test
    void marksItemRegisteredWhenPublishedTitleMatchesName() {
        // 대소문자·공백·기호는 무시하고 비교
        TodoItem item = buildItemWithUpdate(createUpdate("PUBLISH", "Gam Kkot-Dang"));

        assertThat(item.isRegistered()).isTrue();
    }

    @Test
    void ignoresUnpublishedUpdateForRegisteredMark() {
        TodoItem item = buildItemWithUpdate(createUpdate("UNPUBLISH", "감꽃당"));

        assertThat(item.isRegistered()).isFalse();
    }

    @Test
    void doesNotTreatPlaceWithoutCheckResultAsNotFound() {
        OperatorPlace place = createPlace(null);

        TodoLists lists = todoListBuilder.build(
                List.of(place), Optional.of(Map.of()), Map.of(place.placeKey(), Existence.CONFIRMED), List.of());

        assertThat(lists.newContent()).isEmpty();
        assertThat(lists.uncheckedPlaceCount()).isEqualTo(1);
    }

    @Test
    void countsPlaceWhoseExistenceCouldNotBeCheckedAsUnchecked() {
        TodoLists lists = build(createPlace(null), NOT_FOUND, Existence.UNAVAILABLE);

        assertThat(lists.newContent()).isEmpty();
        assertThat(lists.verify()).isEmpty();
        assertThat(lists.uncheckedPlaceCount()).isEqualTo(1);
    }

    private TodoLists build(OperatorPlace place, VisitSeoulCheck check, Existence existence) {
        return todoListBuilder.build(
                List.of(place),
                Optional.of(Map.of(place.placeKey(), check)),
                Map.of(place.placeKey(), existence),
                List.of());
    }

    private TodoItem buildItemWithUpdate(VisitSeoulUpdate update) {
        OperatorPlace place = createPlace(null);
        return todoListBuilder.build(
                        List.of(place),
                        Optional.of(Map.of(place.placeKey(), NOT_FOUND)),
                        Map.of(place.placeKey(), Existence.CONFIRMED),
                        List.of(update))
                .newContent()
                .get(0);
    }

    private VisitSeoulUpdate createUpdate(String type, String title) {
        return new VisitSeoulUpdate("cid", type, "2026-12-01", title, null);
    }

    private OperatorPlace createPlace(String officialContentId) {
        return createPlace(PLACE_KEY, officialContentId);
    }

    private OperatorPlace createPlace(String placeKey, String officialContentId) {
        return new OperatorPlace(
                placeKey, "감꽃당", List.of("감꽃당", "gamkkotdang"), "attraction", null, "근거", officialContentId,
                1_000L, 2, Map.of("en", 2), Set.of(1L, 2L), List.of());
    }
}
