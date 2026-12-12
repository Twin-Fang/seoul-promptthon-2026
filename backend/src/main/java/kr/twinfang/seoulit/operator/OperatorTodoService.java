package kr.twinfang.seoulit.operator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import kr.twinfang.seoulit.analysis.AnalysisRepository;
import kr.twinfang.seoulit.analysis.PlaceMentionRepository;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.operator.OperatorDataTypes.Existence;
import kr.twinfang.seoulit.operator.OperatorDataTypes.PlaceQuery;
import kr.twinfang.seoulit.operator.OperatorDataTypes.UpdatePage;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulCheck;
import kr.twinfang.seoulit.operator.OperatorDataTypes.VisitSeoulUpdate;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoItem;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoLists;
import kr.twinfang.seoulit.operator.OperatorResponses.TodoResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 할 일 조회: 최근 3개월 영상의 장소 > 비짓서울 유무 > 실재 확인 > 분류
 * 외부 호출 동안 DB 연결을 잡지 않도록 트랜잭션을 걸지 않음 (필요한 연관은 조회 때 함께 가져옴)
 */
@Service
@RequiredArgsConstructor
public class OperatorTodoService {

    private static final int PERIOD_MONTH_COUNT = 3;
    // 등록 표시에 쓰는 비짓서울 새 소식: 최신순 첫 쪽
    private static final int UPDATE_PAGE_SIZE = 100;
    private static final String SNAPSHOT_KEY = "todos";

    private final PlaceMentionRepository placeMentionRepository;
    private final AnalysisRepository analysisRepository;
    private final OperatorPlaceCollector operatorPlaceCollector;
    private final OperatorDataClient operatorDataClient;
    private final TodoListBuilder todoListBuilder;
    private final ContentInsightsCalculator contentInsightsCalculator;
    private final OperatorTodoResolutionService operatorTodoResolutionService;
    // 데이터 서버 조회 결과 저장본: 바로 반환하고 뒤에서 갱신, 동시 요청은 1회만 계산
    private final SnapshotCache snapshotCache;

    /**
     * 할 일 조회: 저장된 계산 결과 > 처리 완료 항목 제외 (처리·되돌리기가 바로 반영되도록 제외는 읽을 때마다)
     */
    public TodoResponse findTodos() {
        TodoResponse snapshot = snapshotCache.get(
                SNAPSHOT_KEY, TodoResponse.class, this::createTodos, TodoResponse::isVisitSeoulCheckAvailable);
        return excludeResolvedItems(snapshot);
    }

    // 계산 결과: 처리 완료 제외 전 (비짓서울 확인이 안 된 응답은 저장하지 않음)
    private TodoResponse createTodos() {
        LocalDate periodEnd = LocalDate.now(SeoulTime.ZONE_ID);
        LocalDate periodStart = periodEnd.minusMonths(PERIOD_MONTH_COUNT);
        Instant since = SeoulTime.toStartOfDayInstant(periodStart);
        List<OperatorPlace> places =
                operatorPlaceCollector.collect(placeMentionRepository.findCompletedMentionsSince(since));

        Optional<Map<String, VisitSeoulCheck>> checks =
                operatorDataClient.checkVisitSeoul(places.stream().map(this::toPlaceQuery).toList());
        Map<String, Existence> existence = operatorDataClient.checkExistence(places.stream()
                .filter(place -> needsExistenceCheck(place, checks))
                .map(this::toPlaceQuery)
                .toList());
        List<VisitSeoulUpdate> updates = operatorDataClient.listVisitSeoulUpdates(1, UPDATE_PAGE_SIZE)
                .map(UpdatePage::updates)
                .orElseGet(List::of);

        TodoLists lists = todoListBuilder.build(places, checks, existence, updates);
        return new TodoResponse(
                periodStart,
                periodEnd,
                analysisRepository.countDistinctVideosSince(since),
                checks.isPresent(),
                lists.uncheckedPlaceCount(),
                lists.newContent(),
                lists.verify(),
                lists.translate(),
                lists.outdated(),
                contentInsightsCalculator.calculate(
                        places, lists, checks, todoListBuilder.findRegisteredNames(updates)));
    }

    // 처리 중인 항목 제외 (목록·탭·사이드바 건수가 모두 이 응답에서 나옴)
    private TodoResponse excludeResolvedItems(TodoResponse snapshot) {
        Map<TodoListKind, Set<String>> resolvedKeys = operatorTodoResolutionService.findResolvedPlaceKeysByListKind();
        return new TodoResponse(
                snapshot.periodStart(),
                snapshot.periodEnd(),
                snapshot.totalVideoCount(),
                snapshot.isVisitSeoulCheckAvailable(),
                snapshot.uncheckedPlaceCount(),
                excludeResolved(snapshot.newContent(), TodoListKind.NEW_CONTENT, resolvedKeys),
                excludeResolved(snapshot.verify(), TodoListKind.VERIFY, resolvedKeys),
                excludeResolved(snapshot.translate(), TodoListKind.TRANSLATE, resolvedKeys),
                excludeResolved(snapshot.outdated(), TodoListKind.OUTDATED, resolvedKeys),
                snapshot.contentInsights());
    }

    private List<TodoItem> excludeResolved(
            List<TodoItem> items, TodoListKind listKind, Map<TodoListKind, Set<String>> resolvedKeys) {
        Set<String> resolvedPlaceKeys = resolvedKeys.getOrDefault(listKind, Set.of());
        return items.stream().filter(item -> !resolvedPlaceKeys.contains(item.placeKey())).toList();
    }

    // 공식 장소에 연결됐거나 비짓서울에 있는 곳은 실재를 물을 필요가 없음
    private boolean needsExistenceCheck(OperatorPlace place, Optional<Map<String, VisitSeoulCheck>> checks) {
        boolean isFoundOnVisitSeoul = checks
                .map(checkByKey -> checkByKey.get(place.placeKey()))
                .map(VisitSeoulCheck::isFound)
                .orElse(false);
        return place.officialContentId() == null && !isFoundOnVisitSeoul;
    }

    private PlaceQuery toPlaceQuery(OperatorPlace place) {
        return new PlaceQuery(
                place.placeKey(), place.names(), place.category(), place.areaHint(), place.evidence(),
                place.officialContentId());
    }
}
