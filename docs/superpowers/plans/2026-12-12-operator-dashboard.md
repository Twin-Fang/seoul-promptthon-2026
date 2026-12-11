# 재단 운영자 화면 개편 Implementation Plan

> ※ 이 문서의 `BASE`와 `/Users/chuseok22/...` 절대 경로는 작성자 컴퓨터 기준입니다. 같은 파일이 이 저장소의 같은 경로(`docs/superpowers/…`, `taste/admin-variations/…`)에 있습니다.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/admin`을 열면 재단 담당자가 만들고 고쳐야 할 콘텐츠를 근거와 함께 보는 사이드바 관리자 화면을 만든다.

**Architecture:** BE에 새 패키지 `kr.twinfang.seoulit.operator`를 만들어, 앱 DB의 최근 3개월 영상 장소를 모으고 화면 요청 때마다 데이터 서버 MCP 도구에 물어 목록을 조립한다(저장·캐싱 없음, DB 스키마 변경 없음). FE는 `features/operator`에 사이드바 틀과 화면 4개를 만들고, 지금 대시보드(`DashboardContent`)는 "기존 구역" 화면으로 그대로 끼운다.

**Tech Stack:** Java 21, Spring Boot 3.5, JUnit 5 + AssertJ / Next.js 16.4, React 19, Tailwind 4, `node --test`

**Spec:** `/Users/chuseok22/Workspace/contests/seoul-promptthon/seoul-promptthon-2026/docs/superpowers/specs/2026-12-12-operator-dashboard-design.md`

## Global Constraints

- 작업 위치: `origin/develop`에서 만든 이슈 브랜치의 워크트리. **PR(develop 대상)까지만.** 머지·배포 금지. git force 계열 전부 금지
- `BASE` = `/Users/chuseok22/Workspace/contests/seoul-promptthon/seoul-promptthon-2026`. 스펙·요청서·시안은 커밋 전이라 워크트리에 없으므로 `BASE` 절대 경로로 읽는다
- 데이터 서버에서 받은 값을 DB에 저장하지도 캐싱하지도 않는다. **JPA 엔티티를 바꾸지 않는다**
- BE에서 지역을 계산하지 않고(`radiusMeters` 사용 금지) 로컬 LLM을 부르지 않는다
- 도구가 없거나 `unavailable`·`pending`이면 그 칸을 숨긴다. 예시·가짜 값을 넣지 않는다
- 데이터 서버 호출 제한 8초. 묶음 도구는 한 번에 20곳 이하, `match_place` 동시 5개 이하
- 뜨는 지역: 영상 **3개 이상** 그리고 쇼츠 비율 ≥ 방문율 × **2** (설정값)
- 기간: 최근 3개월. 영상 게시일, 없으면 분석일
- 처리 상태 저장·숨기기·수정·삭제 버튼을 만들지 않는다
- 화면 글은 한국어. 개발자용 문구(환경변수, 파일 경로, 도구 이름) 금지. 색 배경 + 왼쪽 색 띠 알림 박스 금지
- 색·글꼴·반경은 `frontend/src/design/tokens.css` 토큰만. 모양은 `BASE/taste/admin-variations/a-final.html`을 따른다
- 관광객 화면 파일(`features/traveler`, 기존 지도 컴포넌트)을 고치지 않는다
- `tests/sourceRules.test.mjs`가 막는 것: `src/features` 안의 `fetch(`, `px` 값(`w-[240px]` 포함), hex·rgb 색, 300줄 넘는 파일. 지도 원 색은 `design/readTokenColor.ts`로 읽는다. 시안의 px·색 값을 그대로 옮기지 않는다
- 외부에서 온 링크(`visitSeoulUrl`, 관련 콘텐츠·새 소식·영상·축제 `url`)는 모두 `core/toSafeExternalUrl`을 거친다
- FE 코드 작성 전 `frontend/AGENTS.md` 안내대로 `node_modules/next/dist/docs/`의 해당 문서를 읽는다
- 주석은 한국어, 이름은 줄임말 없이. 커밋 메시지: `<이슈 제목> : <feat|fix|design|chore> : <설명> <이슈 URL>`

## Review Focus

1. 데이터 서버에 아직 없는 도구(`check_places`, `find_place_area`, `list_visit_seoul_updates`, 확장 `find_festivals`)를 부르는 경우 → 500이 아니라 "숨김/대신 방법" (Task 2, 4, 6, 7, 9)
2. 장소가 20곳을 넘는 경우(지금 75곳) → 20곳씩 나눠 부르고, 한 묶음이 실패해도 나머지는 보여준다 (Task 2)
3. 기간 안 영상이 0개인 경우 → 비율이 NaN이 아니라 빈 화면 (Task 7)
4. 조회수·게시일·언어가 null인 영상 → 집계가 깨지지 않는다 (Task 3)
5. 장소 이름이 `=`,`+`,`-`,`@`로 시작하는 경우 → CSV에서 수식으로 실행되지 않는다 (Task 5)

---

## File Structure

```
backend/src/main/java/kr/twinfang/seoulit/operator/
  ToolCaller.java              데이터 서버 도구 1회 호출 인터페이스
  OperatorDataClient.java      도구별 호출·묶음 나누기·응답 해석
  OperatorDataTypes.java       도구 응답 record 모음
  OperatorPlace.java           최근 3개월 장소 1곳
  OperatorPlaceCollector.java  언급 목록 > 장소 목록
  TodoListBuilder.java         장소 + 도구 답 > 할 일 4목록
  OperatorTodoService.java     조회 > 도구 호출 > 조립
  AreaTrendCalculator.java     지역 판정 답 > 뜨는 지역
  OperatorAreaService.java
  OperatorUpdateService.java   비짓서울 새 소식
  OperatorFestivalService.java 축제·행사
  OperatorController.java      /api/admin/operator/**
  OperatorResponses.java       FE에 내보내는 record
  OperatorProperties.java      seoulit.operator.*
frontend/src/
  api/seoulitOperatorApiTypes.ts, seoulitOperatorApiClient.ts
  features/operator/
    OperatorShell.tsx, operatorNavigation.ts
    todo/TodoView.tsx, TodoTable.tsx, TodoDetailPanel.tsx, todoFilter.ts, todoExport.ts, useRelatedContent.ts
    news/NewsView.tsx
    areas/AreasView.tsx, AreaBubbleMap.tsx, AreaDetailPanel.tsx
    festivals/FestivalsView.tsx
```

---

### Task 1: 이슈와 워크트리

**Files:** 없음

- [ ] **Step 1:** `gh issue create --repo Twin-Fang/seoul-promptthon-2026 --title "⚙️[기능추가][관리자] 재단 운영자 화면을 할 일 중심 콘솔로 개편" --body <스펙의 의도·목표 절>`. 번호를 `N`으로 둔다
- [ ] **Step 2:** superpowers:using-git-worktrees로 `origin/develop`에서 브랜치 `20261212_#N_기능추가_관리자_재단_운영자_화면_할일_중심_개편` 워크트리를 만든다
- [ ] **Step 3: 시작 상태 확인** — Run: `cd backend && ./gradlew test` 그리고 `cd frontend && npm ci && npm test && npm run lint`. Expected: 전부 통과(실패가 있으면 기록하고 사용자에게 알린다)

---

### Task 2: 데이터 서버 도구 호출

**Files:**
- Create: `operator/ToolCaller.java`, `operator/OperatorDataClient.java`, `operator/OperatorDataTypes.java`
- Modify: `visitseoul/VisitSeoulMcpClient.java` (`implements ToolCaller`)

**관광객 분석을 방해하지 않는 규칙 (반드시 지킨다):**
- `ToolCaller`로 들어오는 호출(운영자 경로)은 모든 도구를 **1번만** 부른다(재시도 없음). 기존 분석 경로의 재시도는 그대로
- 운영자 경로의 `match_place`도 기존 `matchPermits`(동시 5개)를 함께 쓴다
- 병렬 호출은 `OperatorDataClient`가 가진 **전용 고정 실행기 3스레드**로 한다. `ExecutorConfig`의 실행기를 쓰지 않는다
- Test: `backend/src/test/java/kr/twinfang/seoulit/operator/OperatorDataClientTest.java`

**Interfaces — Produces:**

```java
public interface ToolCaller {
    /** 실패했거나 도구가 없으면 빈 값 */
    Optional<JsonNode> callTool(String toolName, Map<String, Object> toolArguments);
}

public final class OperatorDataTypes {
    public record PlaceQuery(String key, List<String> names, String category, String areaHint, String evidence, String placeId) {}
    public record VisitSeoulCheck(boolean isFound, String url, List<String> missingLanguages, String lastUpdatedOn, boolean isOutdated) {}
    public enum Existence { CONFIRMED, UNCONFIRMED, UNAVAILABLE }
    public record RelatedItem(String id, String title, String relation, String reason, String url) {}
    public record RelatedContent(String status, List<RelatedItem> items) {}
    public record SurveyArea(String name, double visitRate, double latitude, double longitude) {}
    public record VisitRates(String source, String sourceUrl, int sampleSize, List<SurveyArea> places) {}
    public record PlaceArea(String status, String areaName, String basis, String outsideName) {}
    public record VisitSeoulUpdate(String cid, String type, String occurredAt, String title, String url) {}
    public record UpdatePage(int page, int pageSize, boolean hasNext, int totalCount, List<VisitSeoulUpdate> updates) {}
    public record Festival(String source, String id, String title, String startsOn, String endsOn, Integer distanceMeters, String url, String imageUrl) {}
    public record FestivalPage(String status, int page, int pageSize, boolean hasNext, Integer totalCount, List<Festival> festivals) {}
}

@Component
public class OperatorDataClient {  // 생성자: OperatorDataClient(ToolCaller toolCaller)
    public Optional<Map<String, VisitSeoulCheck>> checkVisitSeoul(List<PlaceQuery> places);   // 모든 묶음이 실패하면 빈 값
    public Map<String, Existence> checkExistence(List<PlaceQuery> places);                    // 모든 key가 들어 있음
    public RelatedContent findRelatedContent(String name);                                    // 실패 > status "unavailable"
    public Optional<VisitRates> fetchVisitRates();
    public Optional<Map<String, PlaceArea>> findPlaceAreas(List<PlaceQuery> places);
    public Optional<UpdatePage> listVisitSeoulUpdates(int page, int pageSize);
    public Optional<FestivalPage> findFestivals(Double latitude, Double longitude, String source, int page);
}
```

도구 입력·응답 형식: `check_visit_seoul`·`get_visit_rates`·`find_related_content`·`find_festivals`(지금 형식)는 `BASE/docs/superpowers/specs/2026-12-11-operator-dashboard-handover.md`, `check_places`·`find_place_area`·`list_visit_seoul_updates`·`find_festivals`(확장)는 `BASE/docs/superpowers/specs/2026-12-12-data-server-request.md`.

- [ ] **Step 1: 실패하는 테스트 작성** (fake `ToolCaller`는 호출을 기록하는 람다)

```java
@Test void splitsPlacesIntoBatchesOfTwenty() {          // check_visit_seoul, find_place_area는 20곳
    // 45곳 > check_visit_seoul 3회, 각 places 크기 20, 20, 5
    assertThat(calls).extracting(call -> ((List<?>) call.arguments().get("places")).size()).containsExactly(20, 20, 5);
}
@Test void keepsResultsOfSucceededBatchesWhenOneBatchFails() {
    // 두 번째 호출만 Optional.empty()
    assertThat(result).isPresent();
    assertThat(result.get()).hasSize(25);
}
@Test void returnsEmptyWhenVisitSeoulToolIsMissing() { assertThat(result).isEmpty(); }
@Test void fallsBackToMatchPlaceWhenCheckPlacesIsMissing() {
    // check_places는 empty, match_place는 status "mapData" / "unconfirmed" / empty
    assertThat(result).containsEntry("a", Existence.CONFIRMED)
        .containsEntry("b", Existence.UNCONFIRMED).containsEntry("c", Existence.UNAVAILABLE);
}
@Test void marksOnlyTheFailedCheckPlacesBatchAsUnavailable() {
    // 15곳 > 10곳·5곳 두 묶음, 둘째만 실패(첫째가 성공했으므로 match_place로 대신하지 않음)
    assertThat(result.values()).filteredOn(Existence.UNAVAILABLE::equals).hasSize(5);
}
@Test void stopsAskingPlaceAreasWhenTheFirstBatchFails() { assertThat(calls).hasSize(1); assertThat(result).isEmpty(); }
@Test void reportsRelatedContentAsUnavailableWhenCallFails() { assertThat(result.status()).isEqualTo("unavailable"); }
@Test void readsFestivalAnswerWithoutPageFieldsAsOldFormat() {
    // 배포된 도구는 모르는 인자를 무시하고 성공하며 page·hasNext 없이 답한다
    assertThat(calls).singleElement().satisfies(call -> assertThat(call.arguments()).containsEntry("limit", 30).containsEntry("page", 1));
    assertThat(result.get().hasNext()).isFalse();
    assertThat(result.get().totalCount()).isNull();
}
@Test void returnsEmptyFestivalsWhenNoLocationAndExtendedToolIsMissing() { assertThat(result).isEmpty(); assertThat(calls).hasSize(1); }
```

- [ ] **Step 2:** Run: `./gradlew test --tests '*OperatorDataClientTest'` → FAIL (클래스 없음)
- [ ] **Step 3: 구현.** `check_places`는 **10곳씩 2묶음 병렬**. 첫 묶음이 실패하면 도구가 없다고 보고 대신 방법을 쓴다. 대신 방법 전체에 **20초 한도**를 두고 넘은 곳은 UNAVAILABLE. `find_place_area`는 첫 묶음이 실패하면 나머지를 부르지 않고 빈 값, 성공하면 나머지를 병렬로 부른다. `find_festivals`는 좌표가 있으면 `limit: 30`, `page`, `pageSize: 20`, `language: "ko"`를 **한 번에** 보내고, 응답에 `hasNext`가 없으면 `hasNext=false`, `totalCount=null`. `check_places` 대신 방법은 `match_place`(`names`, `areaHints`, `context`, `language: "ko"`)를 동시 5개 이하로 부르고 `status`가 `official|publicData|mapData`면 CONFIRMED. `names`는 빈 값 제거·중복 제거 후 최대 5개. `VisitSeoulMcpClient.callTool(String, Map)`은 기존 private `callTool(PipelineStep.S7, …, new CallTrace())`에 위임
- [ ] **Step 4:** Run: `./gradlew test --tests '*OperatorDataClientTest'` → PASS
- [ ] **Step 5: Commit** (`feat`)

---

### Task 3: 최근 3개월 장소 모으기

**Files:**
- Create: `operator/OperatorPlace.java`, `operator/OperatorPlaceCollector.java`
- Modify: `analysis/PlaceMentionRepository.java`, `analysis/AnalysisRepository.java`, `dashboard/WeeklyPlaceGroupMerger.java` (클래스와 `mergeSamePlaces`, `findOfficialPlace`를 public으로)
- Test: `operator/OperatorPlaceCollectorTest.java` (영상·언급 만드는 도우미는 `dashboard/WeeklyPlaceAggregatorTest`를 따른다)

**Interfaces — Produces:**

```java
public record OperatorPlace(
        String placeKey, String displayName, List<String> names, String category, String areaHint, String evidence,
        String officialContentId,            // 연결 안 됐으면 null (OfficialPlace.getBaseId())
        long viewCount, int videoCount, Map<String, Integer> videoCountByLanguage, Set<Long> videoIds,
        List<OperatorVideo> videos) {
    public record OperatorVideo(String title, String url, String channelTitle, Long viewCount, String language,
            LocalDate publishedOn, String evidence) {}
}
// PlaceMentionRepository: 실패 분석 제외, coalesce(video.publishedAt, analysis.createdAt) >= :since, analysis·video·officialPlace fetch
List<PlaceMention> findCompletedMentionsSince(@Param("since") Instant since);
// AnalysisRepository: 같은 조건의 서로 다른 영상 수
long countDistinctVideosSince(@Param("since") Instant since);

@Component public class OperatorPlaceCollector {
    public List<OperatorPlace> collect(List<PlaceMention> placeMentions);   // 조회수 합 내림차순
}
```

- [ ] **Step 1: 실패하는 테스트**

```java
@Test void sumsViewsOncePerVideo() {      // 같은 영상 2번 분석
    assertThat(places).singleElement().satisfies(place -> {
        assertThat(place.videoCount()).isEqualTo(1);
        assertThat(place.viewCount()).isEqualTo(1_000L);
    });
}
@Test void dropsVideoPlacePairMarkedAsMismatch() { assertThat(places).isEmpty(); }
@Test void toleratesMissingViewCountPublishDateAndLanguage() {
    assertThat(place.viewCount()).isZero();
    assertThat(place.videos().get(0).publishedOn()).isNotNull();            // 분석일
    assertThat(place.videoCountByLanguage()).containsEntry("unknown", 1);
}
@Test void putsOfficialTitlesFirstInNames() {          // 공식 제목 "남산서울타워", 영상 표기 "N서울타워"
    assertThat(place.names()).startsWith("남산서울타워").contains("N서울타워").hasSizeLessThanOrEqualTo(5);
}
@Test void sortsByViewCountDescending() { assertThat(places).extracting(OperatorPlace::displayName).containsExactly("많이", "적게"); }
```

- [ ] **Step 2:** Run: `./gradlew test --tests '*OperatorPlaceCollectorTest'` → FAIL
- [ ] **Step 3: 구현.** `WeeklyPlaceGroupMerger.mergeSamePlaces`로 묶고 (영상, 장소) 쌍 단위로 센다(쌍에 오매칭 표시가 하나라도 있으면 제외). `displayName`: 공식 한국어 제목 > `nameKo` > `nameOriginal`. `names`: **공식 장소의 titleKo, titleEn**, nameKo, nameEn, nameOriginal 순서로 null·중복 제거 후 앞의 5개(데이터 서버는 5개만 본다. 공식 제목이 빠지면 연결된 곳이 "새로 만들 콘텐츠"에 잘못 오른다)
- [ ] **Step 4:** Run: `./gradlew test` → PASS
- [ ] **Step 5: Commit** (`feat`)

---

### Task 4: 할 일 API

**Files:**
- Create: `operator/TodoListBuilder.java`, `operator/OperatorTodoService.java`, `operator/OperatorResponses.java`, `operator/OperatorController.java`
- Test: `operator/TodoListBuilderTest.java`, `operator/OperatorAccessTest.java` (`admin/AdminAccessTest` 형식)

**Interfaces — Consumes:** Task 2의 `OperatorDataClient`, Task 3의 `OperatorPlaceCollector`

**Interfaces — Produces:**

- `GET /api/admin/operator/todos` →
```
{periodStart, periodEnd: "yyyy-MM-dd", totalVideoCount: number, isVisitSeoulCheckAvailable: boolean, uncheckedPlaceCount: number,
 newContent: TodoItem[], verify: TodoItem[], translate: TodoItem[], outdated: TodoItem[]}
TodoItem = {placeKey, displayName, names: string[], category, areaHint|null, viewCount, videoCount,
  videoCountByLanguage: {[code]: number}, why, missingLanguages: string[], lastUpdatedOn|null,
  visitSeoulUrl|null, isRegistered: boolean,
  videos: [{title|null, url|null, channelTitle|null, viewCount|null, language|null, publishedOn, evidence}]}
```
- `GET /api/admin/operator/related?name=` → `{status: "ok"|"notFound"|"pending"|"unavailable", items: [{id, title, relation: "same"|"related", reason, url|null}]}`
- `TodoListBuilder.build(List<OperatorPlace> places, Optional<Map<String, VisitSeoulCheck>> checks, Map<String, Existence> existence, List<VisitSeoulUpdate> updates)` → `TodoLists(List<TodoItem> newContent, verify, translate, outdated)`

**분류 규칙** (`checks`의 key와 `existence`의 key는 `placeKey`):

| 조건 | 목록 |
|---|---|
| found + missingLanguages 있음 | translate |
| found + isOutdated | outdated (translate와 겹칠 수 있음) |
| notFound + (officialContentId 있음 또는 CONFIRMED) | newContent |
| notFound + UNCONFIRMED | verify |
| notFound + UNAVAILABLE | 어디에도 안 넣음 |
| checks가 빈 값(도구 불가) | UNCONFIRMED이고 officialContentId 없는 것만 verify |
| checks는 있는데 그 key가 없음(묶음 실패) | 어디에도 안 넣고 `uncheckedPlaceCount`에 셈. **notFound로 보지 않는다** |

`uncheckedPlaceCount`에는 existence가 UNAVAILABLE이라 빠진 곳도 센다. 언어 이름은 `common/KoreanCodeLabels.toLanguageName`(`ms` 이미 있음).

`checkExistence`는 officialContentId가 없고 found가 아닌 장소만 묻는다.

**이유 글(그대로 쓴다):**
- newContent: `영상 %d개에 나왔고 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.`
- verify: `영상 %d개에 나왔지만 관광 데이터, 음식점 인허가, 지도에서 이 이름을 확인하지 못했습니다.`
- translate: `영상 %d개에 나온 곳인데 비짓서울에 %s판이 없습니다.` (%s: 언어 한국어 이름을 ", "로)
- outdated: `영상 %d개에 나오는데 비짓서울 정보가 %s에 마지막으로 수정됐습니다.`

`isRegistered`: updates 중 type이 PUBLISH·UPDATE인 것의 title을 `PlaceKeyBuilder.normalizeName`한 값이 장소 names 중 하나와 같으면 true.

- [ ] **Step 1: 실패하는 테스트**

```java
@Test void putsConfirmedPlaceMissingFromVisitSeoulIntoNewContent() {
    assertThat(lists.newContent()).singleElement().extracting(TodoItem::why)
        .isEqualTo("영상 2개에 나왔고 실재가 확인됐지만, 비짓서울에서 같은 이름을 찾지 못했습니다.");
}
@Test void treatsLinkedOfficialPlaceAsConfirmedEvenIfExistenceSaysUnconfirmed() { assertThat(lists.newContent()).hasSize(1); assertThat(lists.verify()).isEmpty(); }
@Test void putsUnconfirmedPlaceIntoVerify() { assertThat(lists.verify()).hasSize(1); }
@Test void putsFoundPlaceIntoTranslateAndOutdated() { assertThat(lists.translate()).hasSize(1); assertThat(lists.outdated()).hasSize(1); }
@Test void showsOnlyVerifyWhenVisitSeoulCheckIsUnavailable() {
    assertThat(lists.newContent()).isEmpty(); assertThat(lists.translate()).isEmpty();
    assertThat(lists.outdated()).isEmpty(); assertThat(lists.verify()).hasSize(1);
}
@Test void marksItemRegisteredWhenPublishedTitleMatchesName() { assertThat(item.isRegistered()).isTrue(); }
@Test void ignoresUnpublishedUpdateForRegisteredMark() { assertThat(item.isRegistered()).isFalse(); }
@Test void doesNotTreatPlaceWithoutCheckResultAsNotFound() { assertThat(lists.newContent()).isEmpty(); assertThat(lists.uncheckedPlaceCount()).isEqualTo(1); }
// OperatorAccessTest
@Test void rejectsRelatedNameThatIsBlankOrLongerThan100() throws Exception { /* 관리자 토큰으로 > 400 INVALID_INPUT */ }
@Test void rejectsTodoRequestWithoutAdminToken() throws Exception { /* GET /api/admin/operator/todos > 401 */ }
```

- [ ] **Step 2:** Run: `./gradlew test --tests '*TodoListBuilderTest' --tests '*OperatorAccessTest'` → FAIL
- [ ] **Step 3: 구현.** `OperatorTodoService`의 메서드에 `@Transactional`을 걸지 않는다(외부 호출 동안 DB 연결을 잡는다). 동시에 온 같은 요청은 `common/SingleFlight`로 합친다(저장·캐싱 아님). `/related`는 `name`이 비었거나 100자를 넘으면 `INVALID_INPUT`. since = 서울 오늘 − 3개월의 0시. updates는 `listVisitSeoulUpdates(1, 100)`(빈 값이면 빈 목록)
- [ ] **Step 4:** Run: `./gradlew test` → PASS
- [ ] **Step 5: Commit** (`feat`)

---

### Task 5: 사이드바 틀, 샘플 제거, 할 일 화면

**Files:**
- Create: `api/seoulitOperatorApiTypes.ts`, `api/seoulitOperatorApiClient.ts`, `features/operator/OperatorShell.tsx`, `operatorNavigation.ts`, `todo/{TodoView,TodoTable,TodoDetailPanel}.tsx`, `todo/{todoFilter,todoExport}.ts`, `todo/useRelatedContent.ts`
- Modify: `features/dashboard/DashboardPage.tsx`(로그인 후 `OperatorShell`), `DashboardContent.tsx`("할 일" 구역과 빈 화면의 샘플 버튼·샘플 문구 제거), `dashboardNavigation.ts`("todo" 링크 제거), `CollectionPanel.tsx`("샘플 수집" 버튼·샘플 안내 제거), `CollectionConfirmDialog.tsx`(샘플 수집 확인 문구 제거), `WeeklySummaryBody.tsx`("샘플" 수치 제거), `dashboardLabels.ts`(샘플을 권하는 문구 수정), `backend/.../dashboard/ReportExportService.java`(Markdown의 "샘플 N" 제거)
- Delete: `features/dashboard/PlaceTodoLists.tsx`
- Test: `frontend/tests/operatorTodo.test.mjs`

**Interfaces — Consumes:** Task 4의 두 API. 타입 이름은 `OperatorTodos`, `TodoItem`, `RelatedContent`이고 필드는 Task 4 JSON 그대로.

**Interfaces — Produces:**

```ts
export type OperatorView = "todo" | "areas" | "festivals" | "news" | "legacy";
export function readOperatorView(search: string): OperatorView;   // ?view=…, ?weekStart=만 있으면 "legacy", 모르는 값은 "todo"
export type TodoListKind = "newContent" | "verify" | "translate" | "outdated";
export interface TodoFilter { searchText: string; category: string | null; language: string | null; registered: "all" | "yes" | "no" }
export function filterTodoItems(items: TodoItem[], kind: TodoListKind, filter: TodoFilter): TodoItem[];
export function paginate<T>(items: T[], page: number, pageSize: number): { pageItems: T[]; pageCount: number; page: number };
export function toTodoCsv(items: TodoItem[]): string;      // BOM + 열: 장소,분류,동네,조회수,영상 수,이유,빠진 언어,마지막 수정일
export function toTodoMarkdown(title: string, items: TodoItem[]): string;
```

`OperatorShell`이 `/todos`를 **한 번만** 불러 하위 화면에 내려준다(메뉴를 바꿔도 다시 부르지 않는다). `uncheckedPlaceCount > 0`이면 `{n}곳은 확인하지 못했습니다.`를 보여준다. CSV는 셀 첫 글자가 `= + - @` 탭 CR이면 앞에 `'`, `"`는 두 번, 줄바꿈은 따옴표 안에 둔다. Markdown은 `|`, `[`, `]`와 줄바꿈을 무력화한다.

화면: 왼쪽 사이드바(할 일 / 뜨는 지역 / 축제·행사 / 비짓서울 새 소식 / 기존 구역). 아직 없는 화면의 메뉴는 그 Task에서 켠다. "기존 구역"은 `<DashboardContent />`를 그대로 렌더한다. 할 일 화면은 시안대로: 목록 4개 건수 요약 → 필터 → 표(20개씩) → 행을 누르면 오른쪽 상세(이유, 영상 언어, 근거 영상, 새로 만들 콘텐츠는 관련 콘텐츠). `translate`의 언어 필터는 **빠진** 언어, 다른 목록은 **영상** 언어. `isVisitSeoulCheckAvailable`이 false면 "확인 필요" 외의 목록을 숨긴다. 내려받기는 지금 목록의 **필터된 전체**.

`useRelatedContent(name)`: 상세 패널을 연 항목만 조회. `pending`이면 10초 뒤 다시, 최대 6번. `unavailable`·`notFound`·6번 초과면 관련 콘텐츠 칸을 숨긴다. `relation === "same"`이면 "비짓서울에 있는 것 같음, 확인해 주세요".

- [ ] **Step 1: 실패하는 테스트**

```js
test("old report links open the legacy view", () => {
  assert.equal(readOperatorView("?weekStart=2026-12-07"), "legacy");
  assert.equal(readOperatorView(""), "todo");
  assert.equal(readOperatorView("?view=areas"), "areas");
  assert.equal(readOperatorView("?view=zzz"), "todo");
});
test("translate list filters by missing language", () => {
  assert.deepEqual(filterTodoItems(items, "translate", { ...emptyFilter, language: "ru" }).map((item) => item.placeKey), ["b"]);
});
test("page number is clamped to the last page", () => {
  assert.equal(paginate(Array.from({ length: 25 }), 9, 20).page, 2);
  assert.equal(paginate([], 1, 20).pageCount, 1);
});
test("csv cells cannot start a spreadsheet formula", () => {
  assert.match(toTodoCsv([{ ...item, displayName: "=HYPERLINK(1)" }]), /"'=HYPERLINK\(1\)"/);
});
```

- [ ] **Step 2:** Run: `npm test` → FAIL (모듈 없음)
- [ ] **Step 3: 순수 함수 3개 파일 구현** → `npm test` PASS
- [ ] **Step 4: 화면 구현과 샘플 제거.** 데이터 로딩은 `useRemoteResource`, 파일 저장은 `core/saveBlobAsFile`
- [ ] **Step 5: 확인** — Run: `npm run lint && npm run build` → 통과. `grep -rn "샘플" src/features/dashboard src/features/operator` → 근거 영상 유입 경로 표시(`SOURCE` 라벨 표) 외에 없음
- [ ] **Step 6: 브라우저 확인.** **워크트리의** `backend`에서 BE를 H2로 띄우고(`DATABASE_URL= ADMIN_PASSWORD=local ./gradlew bootRun`) `npm run dev`, 1440·1280 폭에서 로그인 → 할 일, 기존 구역 열림, 콘솔 오류 없음
- [ ] **Step 7: Commit** (`feat`)

---

### Task 6: 비짓서울 새 소식

**Files:**
- Modify: `operator/OperatorController.java`, `operator/OperatorResponses.java`, `frontend/next.config.ts`, `frontend/Dockerfile`(`ARG DATA_SERVER_ORIGIN` 추가), `frontend/.env.example`, 사이드바
- Create: `operator/OperatorUpdateService.java`, `features/operator/news/NewsView.tsx`
- Test: `frontend/tests/webhookRewrite.test.mjs`

**Interfaces — Produces:** `GET /api/admin/operator/updates?page=1` → `{isAvailable, page, pageSize, hasNext, totalCount, updates: [{cid, type, occurredAt, title|null, url|null}]}`. pageSize 20. 도구가 없으면 `isAvailable: false`, 빈 목록.

`next.config.ts`의 rewrites 맨 앞에 `{ source: "/api/webhooks/visitseoul", destination: `${dataServerOrigin}/webhooks/visitseoul` }`를 **`process.env.DATA_SERVER_ORIGIN`이 있을 때만** 넣는다. 기본값을 두지 않는다(받는 쪽이 없는데 공개 POST가 밖으로 평문 전달되는 것을 막는다). 운영 값은 NAS 내부 주소 `http://172.17.0.1:8002`. 데이터 쪽이 다른 경로를 알려주면 그 값으로.

- [ ] **Step 1: 실패하는 테스트**

```js
test("the webhook rewrite comes before the general api rewrite", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  const webhook = source.indexOf('"/api/webhooks/visitseoul"');
  assert.ok(webhook > -1);
  assert.ok(webhook < source.indexOf('"/api/:path*"'));
});
test("the webhook is not forwarded to a default address", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /DATA_SERVER_ORIGIN\s*(\?\?|\|\|)/);
});
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** rewrite, API, `NewsView`(유형 PUBLISH/UPDATE/UNPUBLISH > "등록"/"수정"/"삭제", 이전·다음 쪽) 구현. `isAvailable`이 false면 사이드바에서 메뉴를 숨긴다
- [ ] **Step 4:** `npm test && npm run build && ./gradlew test` → PASS
- [ ] **Step 5: Commit** (`feat`)

---

### Task 7: 뜨는 지역 API

**Files:**
- Create: `operator/AreaTrendCalculator.java`, `operator/OperatorAreaService.java`, `operator/OperatorProperties.java`
- Modify: `operator/OperatorController.java`, `operator/OperatorResponses.java`, `backend/src/main/resources/application.yml`
- Test: `operator/AreaTrendCalculatorTest.java`

**Interfaces — Produces:**

- `application.yml`: `seoulit.operator.rising-minimum-video-count: 3`, `seoulit.operator.rising-multiple: 2.0`
- `AreaTrendCalculator.calculate(List<OperatorPlace> places, Map<String, PlaceArea> areaByPlaceKey, List<SurveyArea> surveyAreas, long totalVideoCount, int minimumVideoCount, double risingMultiple)`
- `GET /api/admin/operator/areas` →
```
{isAvailable, source, sourceUrl, sampleSize, totalVideoCount, minimumVideoCount, risingMultiple,
 pendingPlaceCount, aiEstimatedPlaceCount,
 areas: [{name, latitude, longitude, visitRate, videoCount, shortsRate, multiple, isRising, aiEstimatedPlaceCount, placeKeys}],
 outsideAreas: [{name, videoCount, placeKeys}]}
```
`shortsRate`는 % (소수 1자리), `multiple` = shortsRate ÷ visitRate (소수 1자리). `areas`는 조사 지역 전부(영상 0개 포함), 떠오르는 곳 먼저 multiple 내림차순, 그다음 videoCount 내림차순. `get_visit_rates`나 `find_place_area`가 없으면 `isAvailable: false`.

- [ ] **Step 1: 실패하는 테스트**

```java
@Test void countsAVideoOncePerAreaEvenWithTwoPlaces() { assertThat(area.videoCount()).isEqualTo(1); }
@Test void marksAreaRisingAtExactlyTwiceTheVisitRate() {      // 전체 100, 영상 10 > 10.0%, 방문율 5.0
    assertThat(area.isRising()).isTrue();
}
@Test void doesNotMarkRisingBelowMinimumVideoCount() { assertThat(area.isRising()).isFalse(); }   // 영상 2개
@Test void groupsOutsidePlacesByDongName() { assertThat(trend.outsideAreas()).extracting(OutsideArea::name).containsExactly("망원동"); }
@Test void skipsUndeterminedAndCountsPending() { assertThat(trend.pendingPlaceCount()).isEqualTo(1); }
@Test void countsAiEstimates() { assertThat(trend.aiEstimatedPlaceCount()).isEqualTo(1); }
@Test void returnsZeroRatesWhenThereAreNoVideos() { assertThat(area.shortsRate()).isZero(); assertThat(area.isRising()).isFalse(); }
```

- [ ] **Step 2:** `./gradlew test --tests '*AreaTrendCalculatorTest'` → FAIL
- [ ] **Step 3:** 구현. `findPlaceAreas`에는 모든 장소를 names, areaHint, evidence와 함께 보낸다. `placeId`는 officialContentId에 `-`가 있을 때만(`tour-132183`; 숫자만인 예전 재단 ID는 null). 답에 key가 없는 장소는 `pendingPlaceCount`에 센다. `/areas`는 첫 화면의 할 일이 그려진 **뒤에** 부르고, `isAvailable: true`일 때만 메뉴와 지도가 나타난다(`/updates`도 같다)
- [ ] **Step 4:** `./gradlew test` → PASS
- [ ] **Step 5: Commit** (`feat`)

---

### Task 8: 뜨는 지역 화면과 지도

**Files:**
- Create: `features/operator/areas/{AreasView,AreaBubbleMap,AreaDetailPanel}.tsx`, `areas/bubbleRadius.ts`
- Modify: `todo/TodoView.tsx`(표 아래 작은 지도 + 새 소식 요약), 사이드바
- Test: `frontend/tests/bubbleRadius.test.mjs`

**Interfaces — Consumes:** Task 7의 API, Task 4의 `OperatorTodos`(지역의 할 일은 `placeKeys`로 찾는다), `design/maps/loadGoogleMaps.ts`의 `GOOGLE_MAPS_API_KEY`, `loadGoogleMaps`, `subscribeGoogleMapsFailure`

**Interfaces — Produces:** `toBubbleRadius(videoCount: number, maximumVideoCount: number): number` (픽셀, 최소 8, 최대 28, 면적 비례). `AreaBubbleMap({ areas, selectedName, onAreaSelected, size: "compact" | "large" })`

화면: 기준 문장 `영상이 {n}개 이상이고, 쇼츠 비율이 실태조사 방문율의 {m}배 이상이면 떠오르는 곳으로 봅니다.`, 출처 링크, 지도(영상 1개 이상인 지역만. 떠오르는 곳은 accent 색), 고른 지역의 쇼츠 비율·방문율·배수·AI 추정 건수·할 일, "실태조사에 없는 지역" 목록, 대기 중이면 `{k}곳은 지역을 확인하는 중입니다.`와 "다시 확인" 버튼. 구글이 실패하면 `PlaceDotMap.tsx`의 Leaflet 방식(OpenStreetMap 타일, `circleMarker`)으로 그린다. `isAvailable`이 false면 메뉴와 작은 지도를 숨긴다.

- [ ] **Step 1: 실패하는 테스트**

```js
test("bubble radius grows with area, within limits", () => {
  assert.equal(toBubbleRadius(40, 40), 28);
  assert.equal(toBubbleRadius(0, 40), 8);
  assert.equal(toBubbleRadius(10, 40), 18);   // 8 + (28 - 8) * sqrt(10 / 40)
  assert.equal(toBubbleRadius(0, 0), 8);
});
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** 구현
- [ ] **Step 4:** `npm test && npm run lint && npm run build` → 통과. 브라우저에서 메뉴가 도구 유무에 맞게 보이는지 확인
- [ ] **Step 5: Commit** (`feat`)

---

### Task 9: 축제·행사

**Files:**
- Create: `operator/OperatorFestivalService.java`, `features/operator/festivals/FestivalsView.tsx`
- Modify: `operator/OperatorController.java`, `operator/OperatorResponses.java`, `areas/AreaDetailPanel.tsx`(주변 축제), 사이드바
- Test: `operator/OperatorFestivalTest.java`

**Interfaces — Produces:** `GET /api/admin/operator/festivals?areaName=&source=&page=1` → `{isAvailable, requiresArea, areaNames: string[], page, hasNext, totalCount|null, festivals: [{source, id, title, startsOn, endsOn, distanceMeters|null, url|null, imageUrl|null}]}`. `areaName`이 있으면 `get_visit_rates`의 좌표를 쓴다. 위치 없이 확장 도구가 없으면 `requiresArea: true`.

- [ ] **Step 1: 실패하는 테스트**

```java
@Test void asksForAreaWhenFullListIsNotSupported() { assertThat(response.requiresArea()).isTrue(); assertThat(response.festivals()).isEmpty(); }
@Test void usesAreaCoordinatesWhenAreaIsChosen() { assertThat(lastArguments).containsEntry("latitude", 37.56); }
@Test void rejectsUnknownAreaName() { /* ErrorCode.INVALID_INPUT */ }
```

- [ ] **Step 2:** `./gradlew test --tests '*OperatorFestivalTest'` → FAIL
- [ ] **Step 3:** BE와 화면 구현. 출처: `visitSeoul` > "비짓서울", `seoulCulturalEvent` > "서울시 문화행사". `url`이 있을 때만 링크(`core/toSafeExternalUrl`)
- [ ] **Step 4:** `./gradlew test && npm test && npm run lint && npm run build` → 통과
- [ ] **Step 5: Commit** (`feat`)

---

### Task 10: 전체 확인과 PR

- [ ] **Step 1:** `./gradlew test` / `npm test && npm run lint && npm run build` → 통과
- [ ] **Step 2: 실제 데이터 서버로 확인.** **워크트리의** `backend`에서만 실행한다(`BASE/backend`에서 실행하면 그 폴더의 `.env`를 읽어 운영 DB에 붙는다). `DATABASE_URL= ADMIN_PASSWORD=local DATA_SERVER_TOKEN="$(grep '^DATA_SERVER_TOKEN=' $BASE/backend/.env | cut -d= -f2-)" ./gradlew bootRun`으로 로컬 H2에 띄운다(토큰 출력 금지). H2에 영상 2~3개를 분석해 넣을 키가 없으면 이 단계는 도구 호출 로그 확인까지만. **운영 DB에 BE를 연결하지 않는다**(JPA `ddl-auto: update`와 보존 기간 삭제 작업이 돈다)
- [ ] **Step 3:** 완료 기준 확인(스펙 "완료 기준"). `git diff origin/develop --stat`에 `analysis/*Mention*.java`·`Video.java`의 필드 변경이 없음
- [ ] **Step 4:** `git fetch origin && git merge origin/develop`(rebase·force 금지), 테스트 다시 통과
- [ ] **Step 5:** push 후 develop 대상 PR. 본문에: 바뀐 화면, 아직 없는 데이터 도구와 그때의 동작, 배포 후 할 일(비짓서울 웹훅 주소 `https://seoulit.suhsaechan.kr/api/webhooks/visitseoul` 등록, test 버튼 확인). **머지하지 않는다**
