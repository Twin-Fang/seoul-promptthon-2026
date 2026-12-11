# 분석 대기 화면 개편과 서울 소식 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 쇼츠 분석 대기 화면을 시안 A(진행 막대·쉬운 말 3단계·찾은 장소·서울 소식 카드)로 바꾸고, 카드 내용을 데이터 서버의 실제 값으로 채우는 백엔드 API 1개를 더한다.

**Architecture:** 백엔드는 설정의 이름 목록으로 데이터 서버 `search_places` 를 동시에 조회해 카드 목록을 돌려주고 언어별로 보관한다. 프론트는 순수 함수(단계·진행·찾은 장소·연출 판단)를 테스트로 고정한 뒤, 이를 조합하는 컴포넌트로 `AnalysisLoading` 을 교체한다. 영상 분석 서버(`ai/`)와 분석·타임라인 흐름은 건드리지 않는다.

**Tech Stack:** Spring Boot 3.5 / Java 21 / JUnit5 + Mockito + AssertJ (백엔드), Next.js + React + Tailwind 토큰 + `node --test` (프론트).

**Spec:** `docs/superpowers/specs/2026-12-12-analysis-waiting-screen-design.md` (이 워크트리). 이슈 #222.

## Global Constraints

- 작업 위치는 이 워크트리(`/Users/chuseok22/Workspace/contests/seoul-promptthon/seoul-promptthon-2026-loading`), 브랜치 `20261212_#222_분석_대기_중_영상_장면에서_찾은_장소를_하나씩_보여주기`. **커밋하지 않는다**(마지막에 `/prp-commit` 으로 한다). git 의 force 계열 옵션은 쓰지 않는다.
- 프론트 `frontend/AGENTS.md` 에 따라 Next.js 코드를 쓰기 전에 `frontend` 에서 `npm ci` 를 한 뒤 `node_modules/next/dist/docs/` 의 관련 문서를 읽는다.
- 프론트 규칙(`frontend/tests/sourceRules.test.mjs`): 파일은 300줄 이하(**`design/tokens.css` 는 이미 한도라 한 줄도 더하지 못한다. 새 모션 토큰·키프레임을 만들지 않고 기존 `animate-rise`, `animate-fade`, `animate-shimmer`, `animate-pulse-dot`, `animate-spin-slow` 만 쓴다**), 색은 토큰만(hex·rgb 금지), 임의 픽셀 값 금지(`px` 숫자 금지, `rem`/토큰/Tailwind 단위 사용), `fetch(` 는 `src/api` 밖 금지, 색 띠 안내 상자 금지, 개발자용 문구 금지, 그림자는 `shadow-float`/`shadow-glow` 만, 반경은 `rounded-field/panel/card/hero` 등 토큰만. `i18n/travelerMessagesEnglish.ts` 는 297줄이라 거기에는 연결 두 줄(import, `waiting` 속성)만 더하고 문구는 새 파일에 둔다.
- 프론트 순수 함수 파일은 다른 모듈을 `import type` 으로만 가져온다(`node --test` 가 `.ts` 를 직접 불러오므로 값 import 는 확장자 없는 경로에서 실패한다).
- 린트(`eslint-plugin-react-hooks` 7.x)는 효과 안의 동기 `setState` 와 렌더 중 ref 읽기·쓰기를 막는다. 상태는 렌더 중 "이전 값을 state 에 두고 비교해 갱신하는" 방식으로 만들고, 효과는 타이머·구독에만 쓴다.
- 화면 문구는 한국어와 영어 둘 다 쓴다. 개발자 용어를 화면에 쓰지 않는다.
- 카드 6장: 행사 4(서울빛초롱축제 / Seoul Lantern Festival, 광화문마켓 / Gwanghwamun Market, 서울달 / Seoul Moon (SEOULDAL), 서울라이트 광화문 / Seoul Light Gwanghwamun), 가볼 만한 곳 2(경복궁 / Gyeongbokgung Palace, 남산서울타워 / N Seoul Tower). 행사가 앞. 6초마다 넘김. 카드는 누를 수 없다.
- 안내 문구: 한국어 "보통 1분 안에 끝나요. 기다리는 동안 서울 이야기를 보여드릴게요." 영어는 같은 뜻.
- 제목 4개(한국어): "영상을 살펴보고 있어요" / "서울 공식 정보로 확인하고 있어요" / "장면에 숨은 곳을 찾고 있어요" / "다 찾았어요!". 단계 이름 3개: "영상 살펴보기" / "장소 확인하기" / "숨은 장소 찾기".
- 종류 표시: 행사 "지금 서울에서"(영어 "Happening in Seoul"), 가볼 만한 곳 "가볼 만한 곳"(영어 "Worth a visit"). "장면에서 발견"(영어 "Found in the video").
- 예시·가짜 값으로 채우지 않는다. 카드 조회 실패나 0장이면 카드 칸을 그리지 않는다.
- 데이터 서버 `search_places` 응답 모양은 2026-12-12 운영 조회로 확인했다: `items[]` 각 항목에 `title`, `venue`, `address`, `imageUrl`, `summary`, `period.startsOn`/`period.endsOn`(없으면 null). 카드 사진 호스트는 행사 `culture.seoul.go.kr`, 가볼 만한 곳 `tong.visitkorea.or.kr` 이고 둘 다 `frontend/next.config.ts` 의 `img-src` 에 이미 있다.

## Review Focus

- 같은 영상을 다시 넣어 저장된 결과가 바로 오면 대기 화면·연출 없이 결과가 뜬다 (→ Task 4 `shouldStartReveal`).
- 타임라인이 실패하거나 시간 초과여도 연출 없이 찾은 만큼의 결과가 뜬다 (→ Task 4 `shouldStartReveal`, 새 장소 0).
- 글 분석 6단계는 끝났지만 최종 응답이 아직인 순간에 "장소 확인하기" 가 진행 중으로 남고, 캡션만 넣은 입력에서도 응답 전에 막대가 100% 가 되지 않는다 (→ Task 4 `toWaitingStages`).
- 설명 글 장소 이름에 빈 문자열·공백·중복이 섞여 와도 찾은 장소 칩이 깨끗하다 (→ Task 4 `toFoundPlaceChips`).
- 데이터 서버가 일부만 응답하거나 죽어 있어도 카드 API 가 오래 매달리지 않고, 일시 실패가 굳지 않으며, 영어 화면에서 행사 제목이 한국어뿐이어도 정상이다 (→ Task 2 `SeoulCardService`).

---

## Part A. 백엔드

### Task 1: 카드 모델·이름 설정·결과 고르기

**Files:**
- Create: `backend/src/main/java/kr/twinfang/seoulit/seoulcard/SeoulCardType.java`, `SeoulCard.java`, `SeoulCardProperties.java`, `SeoulCardMatcher.java`
- Create: `backend/src/main/java/kr/twinfang/seoulit/visitseoul/SecureImageUrl.java`
- Modify: `backend/src/main/java/kr/twinfang/seoulit/nearby/NearbyService.java` (사진 주소 변환을 `SecureImageUrl` 로 대신, 동작 그대로)
- Modify: `backend/src/main/resources/application.yml` (`seoulit.seoul-cards` 추가)
- Test: `backend/src/test/java/kr/twinfang/seoulit/seoulcard/SeoulCardMatcherTest.java`, `backend/src/test/java/kr/twinfang/seoulit/visitseoul/SecureImageUrlTest.java`, 기존 `nearby/NearbyServiceTest.java` 가 그대로 통과

**Interfaces:**
- Produces:
  - `enum SeoulCardType { EVENT, ATTRACTION }`
  - `record SeoulCard(SeoulCardType type, String name, String startsOn, String endsOn, String venue, String summary, String imageUrl)` — `startsOn`/`endsOn` 은 `YYYY-MM-DD` 또는 null, 나머지 없으면 null.
  - `@ConfigurationProperties(prefix = "seoulit.seoul-cards") record SeoulCardProperties(List<CardName> events, List<CardName> attractions)` 와 `record CardName(String name, String nameEn)`. 목록이 null 이면 빈 목록, 이름은 앞뒤 공백 제거, `nameEn` 이 비면 `name`.
  - `final class SeoulCardMatcher`: `static Optional<JsonNode> pickMatch(JsonNode searchResult, String searchName)` (`searchResult.items` 중에서 고름), `static SeoulCard toCard(JsonNode item, SeoulCardType type, String displayName)`.
  - `final class SecureImageUrl` (`visitseoul` 패키지): `public static String toSecureOrNull(String imageUrl)` — `http://` 는 `https://` 로, `https://` 는 그대로, 그 밖(빈 문자열·null 포함)은 null.

- [ ] **Step 1: 실패하는 테스트 작성** — `SeoulCardMatcherTest` (데이터 서버 응답 모양의 JSON 문자열을 `ObjectMapper` 로 읽어 사용). 테스트 이름과 단언:
  - `picksExactTitleOverLongerTitles`: items 제목 `["경복궁 건청궁", "경복궁"]`, 이름 `경복궁` → 제목이 `경복궁` 인 항목.
  - `picksShortestTitleContainingNameWhenNoExactTitle`: 제목 `["[서울시] 2026 서울라이트 광화문 [윤슬 : 시간의 수면]", "2026 서울라이트 광화문"]`, 이름 `서울라이트 광화문` → 두 번째.
  - `ignoresUnrelatedResults`: 이름 `서울달`, items 제목 `["서울, 소원을 남겨봐 [Seoul XR Festival]", "서울달(SEOULDAL)"]` → `서울달(SEOULDAL)` 항목. items 가 전부 무관하면 `Optional.empty()`.
  - `matchesIgnoringSpacesAndCase`: 제목 `서울 달` / 이름 `서울달` → 일치, 제목 `N Seoul Tower` / 이름 `n seoul tower` → 일치.
  - `convertsItemToCardWithDisplayNameAndSecureImage`: item `{"title":"2026 서울빛초롱축제","venue":"청계천 일대","period":{"startsOn":"2026-12-11","endsOn":"2027-01-31"},"imageUrl":"http://culture.seoul.go.kr/a.jpg","summary":null}` + 표시 이름 `서울빛초롱축제` → `SeoulCard(EVENT, "서울빛초롱축제", "2026-12-11", "2027-01-31", "청계천 일대", null, "https://culture.seoul.go.kr/a.jpg")`.
  - `convertsAttractionWithoutPeriod`: `period` 없음·`summary` 있음·`venue` 없음·`address` 있음 → `startsOn`/`endsOn` null, `venue` 는 `address` 값, `summary` 그대로.
  - `SecureImageUrlTest`: `http→https`, `https 그대로`, `null/빈 문자열/ftp → null`.
- [ ] **Step 2: 실패 확인** — Run: `cd backend && ./gradlew test --tests 'kr.twinfang.seoulit.seoulcard.*' --tests 'kr.twinfang.seoulit.visitseoul.SecureImageUrlTest'` / Expected: 컴파일 실패(클래스 없음).
- [ ] **Step 3: 위 Interfaces 대로 구현.** `pickMatch` 는 공백을 모두 빼고 소문자로 만든 제목이 같은 방식으로 만든 이름을 포함하는 항목만 남기고, 그중 제목이 이름과 같은 것, 없으면 제목이 가장 짧은 것을 고른다. `toCard` 의 `venue` 는 `venue` 가 없으면 `address`. `NearbyService` 의 비공개 사진 주소 변환(상수 포함)을 `SecureImageUrl.toSecureOrNull` 호출로 바꾸고 지운다. `application.yml` 의 `seoulit.seoul-cards.events` / `attractions` 에 Global Constraints 의 6개를 `name`/`name-en` 으로 적는다(가볼 만한 곳은 `남산서울타워`/`N Seoul Tower`).
- [ ] **Step 4: 통과 확인** — Run: `cd backend && ./gradlew test --tests 'kr.twinfang.seoulit.seoulcard.*' --tests 'kr.twinfang.seoulit.visitseoul.*' --tests 'kr.twinfang.seoulit.nearby.*'` / Expected: PASS.

### Task 2: 데이터 서버 조회, 서비스(보관), API

**Files:**
- Modify: `backend/src/main/java/kr/twinfang/seoulit/visitseoul/VisitSeoulMcpClient.java`
- Create: `backend/src/main/java/kr/twinfang/seoulit/seoulcard/SeoulCardService.java`, `SeoulCardController.java`
- Test: `backend/src/test/java/kr/twinfang/seoulit/seoulcard/SeoulCardServiceTest.java`

**Interfaces:**
- Consumes (Task 1): `SeoulCardProperties`, `SeoulCardMatcher`, `SeoulCard`, `SeoulCardType`. 이미 있는 것: `common/SingleFlight`, `common/SeoulTime.ZONE_ID`, `common/ShareRequestRateLimiter`, `analysis/AnalysisResultStore#saveCallsWithoutAnalysis`, `calllog/CallTrace`.
- Produces:
  - `VisitSeoulMcpClient#searchPlacesByName(String name, List<String> categories, java.time.LocalDate onDate, String language, CallTrace callTrace): Optional<JsonNode>` — `search_places` 를 `query`=name, `categories`, `language`, `pageSize`=10 으로 부르고, `onDate` 가 null 이 아니면 `startDate`=`endDate`=그 날짜(`YYYY-MM-DD`)를 더한다. 실패하면 `Optional.empty()`. 기존 `searchNearbyPlaces` 와 같은 `PipelineStep.S7` 로 기록한다.
  - `SeoulCardService#findCards(String uiLanguage): List<SeoulCard>` — `ko` 면 한국어, 그 밖은 영어. **공개 생성자 `@Autowired SeoulCardService(VisitSeoulMcpClient, AnalysisResultStore, SeoulCardProperties)` 가 `Clock.systemUTC()` 로 패키지 비공개 4인자 생성자(마지막이 `Clock`)에 위임**한다(`admin/AdminSessionTokenService` 와 같은 방식, `@Autowired` 가 없으면 기동 실패).
  - `GET /api/seoul-cards?language=en` → `List<SeoulCard>` (JSON 배열). `ShareRequestRateLimiter` 로 제한(`NearbyController` 와 같은 방식), `language` 기본값 `en`.

규칙:
- 행사 조회: `categories=["event"]`, `onDate`=서울 시간 오늘(`LocalDate.now(clock.withZone(SeoulTime.ZONE_ID))`), `language` 는 **화면 언어와 상관없이 `"ko"`**, 검색 이름은 설정의 `name`. 가볼 만한 곳 조회: `categories=["attraction"]`, `onDate` null, `language`=화면 언어, 검색 이름은 한국어 화면 `name`·영어 화면 `nameEn`. 카드의 `name` 은 한국어 화면 `name`, 영어 화면 `nameEn`.
- 6건 조회를 동시에 한다(가상 스레드 실행기 `Executors.newVirtualThreadPerTaskExecutor()`). 결과 순서는 설정 순서(행사 먼저)를 지킨다. 같은 언어의 동시 요청은 `SingleFlight` 로 1건만 실행한다.
- 보관(언어별, `Clock` 기준 만료): 모두 성공(조회 실패 0건)하고 카드가 1장 이상이면 1시간, 일부 조회 실패가 있으면 5분, 전부 실패하거나 카드가 0장이면 30초. "실패" 는 `Optional.empty()`, "맞는 결과 없음"(끝난 행사 등)은 실패가 아니다.
- 보관값을 돌려줄 때는 `CallTrace` 를 만들지도 저장하지도 않는다. 실제로 조회했을 때만 `CallTrace` 를 만들고 `finally` 에서 `saveCallsWithoutAnalysis` 로 저장한다.

- [ ] **Step 1: 실패하는 테스트 작성** — `SeoulCardServiceTest` (`VisitSeoulMcpClient` 는 Mockito mock, `AnalysisResultStore` 는 mock, 시간은 **옮길 수 있는 테스트용 `Clock`** — `admin/AdminAccessTest` 의 `MutableClock` 방식). 테스트 이름과 단언:
  - `returnsEventsBeforeAttractionsInConfiguredOrder`: 행사 2·가볼 만한 곳 1 설정, 모두 응답 → 목록 순서가 행사 2개, 가볼 만한 곳 1개.
  - `queriesEventsForTodayInSeoulTimeAlwaysInKorean`: 시계를 `2026-12-11T16:00:00Z`(서울 12-12 01:00)로 두고 `findCards("en")` → 행사 조회의 `onDate`=`2026-12-12`, `language`=`"ko"`, `name`=한국어 이름; 가볼 만한 곳 조회의 `onDate`=null, `language`=`"en"`, `name`=`nameEn`. (`ArgumentCaptor`)
  - `showsConfiguredNamesInRequestedLanguage`: `findCards("ko")` 카드 `name` 은 `name`, `findCards("en")` 은 `nameEn`.
  - `skipsNamesWithoutMatch`: 한 행사 응답의 items 가 전부 무관 → 그 이름만 빠지고 나머지는 나온다.
  - `cachesFullSuccessPerLanguageForOneHour`: 같은 언어로 두 번 부르면 두 번째는 `searchPlacesByName` 호출이 늘지 않고 `AnalysisResultStore` 저장도 늘지 않는다. 시계를 59분 뒤로 옮겨도 캐시, 61분 뒤면 다시 조회. `ko` 와 `en` 은 따로 보관.
  - `cachesPartialFailureForFiveMinutes`: 이름 하나가 `Optional.empty()` → 나온 카드는 돌려주고, 4분 뒤에는 캐시, 6분 뒤에는 다시 조회.
  - `cachesEmptyOrAllFailedOnlyThirtySeconds`: 전부 실패(또는 전부 무관 결과) → 빈 목록(예외 아님), 29초 뒤 캐시, 31초 뒤 다시 조회.
  - `concurrentRequestsShareOneLookup`: 같은 언어로 두 스레드가 동시에 호출하고 조회가 지연되도록 만든 mock → `searchPlacesByName` 호출 수가 6 을 넘지 않는다.
- [ ] **Step 2: 실패 확인** — Run: `cd backend && ./gradlew test --tests 'kr.twinfang.seoulit.seoulcard.SeoulCardServiceTest'` / Expected: 컴파일 실패.
- [ ] **Step 3: 구현.** 보관은 언어별 `ConcurrentHashMap` + 만료 시각(`LiveInfoCache` 방식 참고). `SeoulCardController` 는 `@RestController @RequestMapping("/api")`.
- [ ] **Step 4: 통과 확인** — Run: `cd backend && ./gradlew test` / Expected: 전체 PASS(`@SpringBootTest` 인 기존 테스트가 기동에 성공해야 한다).

---

## Part B. 프론트

### Task 3: 카드 API 타입·클라이언트·모의 응답, 기간 문구

**Files:**
- Create: `frontend/src/api/seoulitSeoulCardApiTypes.ts`, `frontend/src/api/mock/mockSeoulCardFixture.ts`, `frontend/src/features/traveler/toSeoulCardPeriod.ts`
- Modify: `frontend/src/api/seoulitApiClient.ts`, `frontend/src/api/mock/mockSeoulitApi.ts`
- Test: `frontend/tests/seoulCardPeriod.test.mjs`

**Interfaces:**
- Produces:
  - `type SeoulCardType = "EVENT" | "ATTRACTION"`; `interface SeoulCard { type: SeoulCardType; name: string; startsOn: string | null; endsOn: string | null; venue: string | null; summary: string | null; imageUrl: string | null }`
  - `fetchSeoulCards(uiLanguage: UiLanguage): Promise<SeoulCard[]>` — `GET /api/seoul-cards?language=...` (`fetchNearbyInfo` 와 같은 방식, `requestJson`).
  - `toSeoulCardPeriod(startsOn: string | null, endsOn: string | null, uiLanguage: UiLanguage, yearRoundText: string): string | null` — 순수 함수, 다른 모듈은 `import type` 만.
  - 모의 응답 `/api/seoul-cards` → 카드 6장 고정값(행사 4·가볼 만한 곳 2). 사진은 한 장만 레포의 로컬 사진 `/home/hero-palace.jpg`, 나머지는 `null`(화면 확인에서 사진 있는 카드와 없는 카드를 모두 보기 위해).

- [ ] **Step 1: 실패하는 테스트 작성** — `seoulCardPeriod.test.mjs`:
  - `ko 기간`: `toSeoulCardPeriod("2026-12-11","2027-01-31","ko","상시") === "12.11 ~ 1.31"`
  - `en 기간`: `toSeoulCardPeriod("2026-12-11","2027-01-31","en","Year-round") === "Dec 11 – Jan 31"` (가운데는 en dash 양옆 공백)
  - `하루`: `("2026-12-12","2026-12-12","ko","상시") === "12.12"`
  - `상시`: `("2024-08-23","2029-12-30","ko","상시") === "상시"` (끝 날짜가 시작일로부터 1년을 넘으면)
  - `없음`: `(null,null,"ko","상시") === null`, 끝 날짜만 없어도 `null`
- [ ] **Step 2: 실패 확인** — Run: `cd frontend && node --test tests/seoulCardPeriod.test.mjs` / Expected: FAIL(모듈 없음).
- [ ] **Step 3: 구현.** 날짜는 `YYYY-MM-DD` 문자열을 UTC 로 해석해 월·일만 쓴다(시간대에 따라 하루 밀리지 않게). 영어 월 표기는 `Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" })`.
- [ ] **Step 4: 통과 확인** — Run: `cd frontend && node --test tests/seoulCardPeriod.test.mjs` / Expected: PASS.

### Task 4: 단계·진행·찾은 장소·연출 판단 (순수 함수)

**Files:**
- Create: `frontend/src/features/traveler/waitingStages.ts`, `toFoundPlaceChips.ts`, `sceneReveal.ts`
- Test: `frontend/tests/waitingStages.test.mjs`, `frontend/tests/foundPlaceChips.test.mjs`, `frontend/tests/sceneReveal.test.mjs`

**Interfaces:**
- Consumes: `PipelineStepView`, `createInitialStepViews`, `applyStepEvent`, `toEstimatedStepViews`, `toFinishingStepViews` (`frontend/src/features/traveler/pipelineStepViews.ts`, 이미 있음).
- Produces:
  - `waitingStages.ts`: `type WaitingStageKey = "reading" | "checking" | "scenes"`; `type WaitingStageStatus = "pending" | "active" | "done"`; `interface WaitingStage { key: WaitingStageKey; status: WaitingStageStatus }`; `toWaitingStages(input: { stepViews: PipelineStepView[]; isTextAnalysisRunning: boolean; hasSceneStage: boolean; isReadingScenes: boolean }): WaitingStage[]`; `toWaitingProgress(stages: WaitingStage[], activeSeconds: number): number` (0~1); `toActiveStageKey(stages: WaitingStage[]): WaitingStageKey | "done"` (진행 중인 첫 단계, 모두 `done` 이면 `"done"`, 진행 중인 것이 없고 `done` 도 아니면 첫 단계).
  - `toFoundPlaceChips.ts`: `interface FoundPlaceChip { key: string; name: string; isFromScene: boolean }`; `toFoundPlaceChips(input: { stepViews: PipelineStepView[]; places: ReadonlyArray<{ placeMentionId: number; displayName: string }> | null; scenePlaceIds: ReadonlySet<number>; visibleSceneCount: number }): FoundPlaceChip[]`.
  - `sceneReveal.ts`: `MAXIMUM_REVEAL_MILLISECONDS = 2000`; `MAXIMUM_REVEAL_STEP_MILLISECONDS = 600`; `toRevealStepMilliseconds(newPlaceCount: number): number`; `shouldStartReveal(input: { wasReadingScenes: boolean; isReadingScenes: boolean; newPlaceCount: number; isMotionReduced: boolean }): boolean`.

규칙(구현 기준):
- 글 분석 6단계 `S1~S6` 중 `done`/`skipped`/`failed` 는 끝난 것으로 본다. `reading` = S1·S2, `checking` = S3~S6.
- `toWaitingStages`: 단계 목록은 `hasSceneStage` 가 참이면 `reading, checking, scenes`, 아니면 `reading, checking`. **`isTextAnalysisRunning` 이 참인 동안은(S1~S6 이 모두 끝났어도 최종 응답 전이므로) `checking` 이 끝나지 않는다.** `isTextAnalysisRunning` 이 거짓이면 `reading`·`checking` 은 `done`. 참이면 `reading` 은 S1·S2 가 모두 끝났을 때 `done`, 아니면 `active`; `checking` 은 `reading` 이 `done` 이 아니면 `pending`, `reading` 이 `done` 이면 `active`. `scenes` 는 `isReadingScenes` 면 `active`; 글 분석이 끝났고(`isTextAnalysisRunning` 거짓) 장면 읽기도 아니면 `done`; 그 밖(글 분석 중)은 `pending`.
- `toWaitingProgress`: 단계 개수가 3이면 단계 끝 값이 `[0.25, 0.5, 1]`, 2이면 `[0.5, 1]`. 끝난 단계는 그 단계 끝 값, 모두 끝났으면 1, 진행 중인 단계는 `시작값 + (끝값 - 시작값) * 0.9 * (1 - exp(-activeSeconds / 8))`, 아직 시작 안 한 단계는 그 앞 단계 끝 값. 응답이 오기 전에는 한 단계의 끝 값을 넘지 않는다.
- `toFoundPlaceChips`: `places` 가 null 이 아니면 그 목록에서 만들고(중복 제거 없음), `scenePlaceIds` 에 든 것은 `isFromScene` 참이며 그중 앞에서 `visibleSceneCount` 개만 보인다(나머지는 아직 숨김). `places` 가 null 이면 `stepViews` 의 S2 `detailFacts.placeNames` 를 쓰고, 이때만 이름을 정리한다: 앞뒤 공백 제거, 빈 문자열 제거, 대소문자 구분 없이 같은 이름은 하나만. `key` 는 `name-{소문자로 만든 이름}` 이고, `places` 에서 같은 이름이 둘 이상이면 두 번째부터 `name-{소문자 이름}-{placeMentionId}`(S2 이름에서 결과 장소로 바뀔 때 같은 이름의 칩은 같은 key 라 다시 등장하지 않는다).
- `toRevealStepMilliseconds(n)`: `n <= 0` 이면 0, 아니면 `floor(min(600, 2000 / (n + 1)))`. 연출은 시작 즉시 칩 1개, 그 뒤 간격마다 1개씩 늘리고, 마지막 칩이 뜬 뒤 한 간격을 더 둔 다음 끝낸다(총 `(n + 1) * 간격 <= 2000`).
- `shouldStartReveal`: `wasReadingScenes` 가 참이고 `isReadingScenes` 가 거짓이며 `newPlaceCount > 0` 이고 `isMotionReduced` 가 거짓일 때만 참.

- [ ] **Step 1: 실패하는 테스트 작성** (`stepViews` 는 `createInitialStepViews()` 와 `applyStepEvent` 로 만든다. 이벤트 모양은 `{ step: "S1", status: "COMPLETED" }`). 테스트 이름과 단언:
  - `waitingStages.test.mjs`:
    - `글 분석 시작 직후`: 초기 stepViews, `isTextAnalysisRunning` 참, `hasSceneStage` 참, `isReadingScenes` 거짓 → 상태 `[active, pending, pending]`.
    - `S1·S2 가 끝나면 확인 단계`: S1·S2 `COMPLETED` → `[done, active, pending]`.
    - `S6 까지 끝났어도 최종 응답 전이면 확인 단계가 진행 중`: S1~S6 모두 `COMPLETED`, `isTextAnalysisRunning` 참 → `[done, active, pending]`; `hasSceneStage` 거짓이면 `[done, active]` 이고 `toWaitingProgress(..., 1000)` 이 `< 1`.
    - `글 분석이 끝나면 장면 단계`: `isTextAnalysisRunning` 거짓, `isReadingScenes` 참 → `[done, done, active]`.
    - `장면 읽기 끝`: `isReadingScenes` 거짓 → 셋 다 `done`.
    - `캡션만 입력`: `hasSceneStage` 거짓, 글 분석 끝 → 길이 2, 둘 다 `done`.
    - `일반 호출로 넘어간 경우`: `toEstimatedStepViews(0)` 과 `toFinishingStepViews(...)` 로 만든 stepViews(`isTextAnalysisRunning` 참) 에서도 `reading` 또는 `checking` 이 `active` 이고 `toActiveStageKey` 가 `"done"` 이 아니다.
    - `toActiveStageKey`: `[done,active,pending]` → `"checking"`, 모두 `done` → `"done"`.
    - `진행 막대`: `[done,done,active]` 에 `activeSeconds=0` → `0.5`; 1000 → `<= 0.95` 이고 `> 0.94`; `[done,done,done]` → `1`; `[active,pending,pending]` 에 0 → `0`; 2단계 `[done,done]` → `1`, `[done,active]` 에 0 → `0.5`; 값은 `activeSeconds` 가 늘수록 줄지 않는다.
  - `foundPlaceChips.test.mjs`:
    - `S2 이름 정리`: S2 `COMPLETED` + `detailFacts.placeNames=["광장시장","  익선동 한옥거리 ","","광장시장"]`, `places` null → 이름 `["광장시장","익선동 한옥거리"]`, 모두 `isFromScene` 거짓, key `["name-광장시장","name-익선동 한옥거리"]`.
    - `이름이 없으면 빈 목록`: 초기 stepViews, `places` null → `[]`.
    - `장면 장소는 보이는 개수만큼`: places 3개(id 1,2,3), `scenePlaceIds={2,3}`, `visibleSceneCount=1` → id 1, 2 만 보이고 2 는 `isFromScene` 참.
    - `연출 전`: `scenePlaceIds` 가 비어 있으면 places 전부 보이고 `isFromScene` 거짓.
    - `결과 장소는 중복을 그대로 두고 key 만 구분`: places 에 같은 `displayName` 둘 → 칩 2개, key 가 서로 다름.
    - `같은 이름이면 전환 때 key 유지`: S2 이름 `["광장시장"]` 의 key 와 places `displayName "광장시장"` 의 key 가 같다.
  - `sceneReveal.test.mjs`:
    - `toRevealStepMilliseconds`: `0→0`, `1→600`, `2→600`, `5→333`, `10→181`, `(n + 1) * 결과 <= 2000` (n=1..30).
    - `shouldStartReveal`: 장면 읽기 `true→false` + 새 장소 2 + 모션 허용 → 참; 처음부터 `false→false`(저장된 결과) → 거짓; `true→false` + 새 장소 0(실패·시간 초과) → 거짓; 모션 줄이기 → 거짓; `true→true` → 거짓.
- [ ] **Step 2: 실패 확인** — Run: `cd frontend && node --test tests/waitingStages.test.mjs tests/foundPlaceChips.test.mjs tests/sceneReveal.test.mjs` / Expected: FAIL(모듈 없음).
- [ ] **Step 3: 위 규칙대로 세 파일 구현.** 다른 모듈은 `import type` 만 쓴다.
- [ ] **Step 4: 통과 확인** — Run: `cd frontend && node --test tests/waitingStages.test.mjs tests/foundPlaceChips.test.mjs tests/sceneReveal.test.mjs` / Expected: PASS.

### Task 5: 문구·컴포넌트·화면 교체

**Files:**
- Create: `frontend/src/i18n/WaitingMessages.ts`, `waitingMessagesKorean.ts`, `waitingMessagesEnglish.ts`
- Create: `frontend/src/features/traveler/useSceneReveal.ts`, `useSeoulCards.ts`, `WaitingProgress.tsx`, `FoundPlaceChips.tsx`, `SeoulCardCarousel.tsx`
- Modify: `frontend/src/i18n/TravelerMessages.ts`, `travelerMessagesKorean.ts`, `travelerMessagesEnglish.ts` (`waiting: WaitingMessages` 연결만, 한 줄씩)
- Modify: `frontend/src/features/traveler/AnalysisLoading.tsx` (새 구성으로 교체), `AnalysisResultView.tsx`
- Delete: `frontend/src/features/traveler/WaitingStepList.tsx`, `SeoulFactsCarousel.tsx`
- Modify(문구 정리): 이 작업 뒤 `grep` 으로 아무 코드도 쓰지 않는 키만 지운다. 지울 후보: `seoulFactsTitle`, `seoulFacts`, `formatSeoulFactButton`, `sceneStepLabel`, `elapsedLabel`, `openVideoLabel`, `liveProgressHint`, `estimatedProgressHint`, `finishingProgressHint`, `progressTitle`. **남길 것**: `pendingTitle`, `pendingHint`, `pendingStepLabels`(`EstimatedTimelineProgress` 사용), `pipelineTitle`, `pipelineStepLabelByStepId`(`PipelineStepper` 사용). `useAnalysisRunner.ts` 와 `runnerState.progressMode` 는 손대지 않는다(범위 밖, 화면 쪽 `ProgressMode` import 만 지운다). `toCleanVideoTitle` 은 `VideoHeader` 가 쓰므로 둔다.
- Test: `frontend/tests/sourceRules.test.mjs` 포함 전체 테스트

**Interfaces:**
- Consumes: Task 3·4 의 모든 것, 기존 `useCachedRequest(requestKey: string | null, request: () => Promise<Result>)`(`features/traveler/usePlaceInfo.ts`), `Icon`, `joinClassNames`, 디자인 토큰.
- Produces:
  - `WaitingMessages`: `introText`, `headings: Record<WaitingStageKey | "done", string>`, `stageLabels: Record<WaitingStageKey, string>`, `progressLabel`, `foundTitle`, `fromSceneBadge`, `cardKindLabels: Record<SeoulCardType, string>`, `yearRoundText`, `formatCardDotLabel(cardNumber: number): string`. 값은 Global Constraints 의 문구.
  - `useSceneReveal(input: { isRunning: boolean; isReadingScenes: boolean; places: ReadonlyArray<{ placeMentionId: number }> | null }): { isRevealing: boolean; visibleSceneCount: number; scenePlaceIds: ReadonlySet<number> }`. 구현 방식(린트·깜빡임 방지): 이전 렌더의 `isReadingScenes` 와 "장면 읽기 시작 때의 장소 id 들"을 `useState` 에 두고 **렌더 중에** 비교해 갱신한다. `isReadingScenes` 가 참→거짓으로 바뀐 그 렌더에서 `shouldStartReveal` 이 참이면 같은 렌더에 `isRevealing` 이 참이어야 한다(결과 화면이 한 번도 그려지지 않게). 새 장소 id = 현재 `places` 중 기억해 둔 id 에 없던 것. 효과는 타이머만: 시작 즉시 `visibleSceneCount` 1, `toRevealStepMilliseconds` 간격마다 +1, 마지막 칩 뒤 한 간격 뒤에 `isRevealing` 을 거짓으로. `isRunning` 이 참이 되면(새 분석 시작) 기억한 값과 연출을 버린다. 모션 줄이기는 `useSyncExternalStore` 로 `window.matchMedia("(prefers-reduced-motion: reduce)")` 를 구독(서버 렌더 값은 `false`). 타이머는 정리한다.
  - `useSeoulCards(uiLanguage: UiLanguage, isEnabled: boolean): SeoulCard[]` — `useCachedRequest(isEnabled ? "seoul-cards:" + uiLanguage : null, () => fetchSeoulCards(uiLanguage))`, 로딩·실패·비활성이면 빈 배열.
  - `WaitingProgress({ stages, activeSeconds, messages }): JSX`: 막대(`role="progressbar"`, `aria-label`, `aria-valuemin`=0, `aria-valuemax`=100, `aria-valuenow`=퍼센트 정수, 채움은 `transform: scaleX` 와 `transition-transform` 만)와 3(또는 2)단계 줄(끝남 ✓, 진행 중 점 `animate-pulse-dot`, 대기 흐리게; 진행 중 줄 `aria-current="step"`).
  - `FoundPlaceChips({ chips, isWaitingForMore, messages })`: 제목 "지금까지 찾은 곳 N"(N = 칩 수), 칩(꽃 아이콘 `/home/flower-emblem.png`, 장면 장소는 `fromSceneBadge`, 새로 생긴 칩만 `animate-rise`), `isWaitingForMore` 면 반짝이는 빈 칩(`animate-shimmer`, `aria-hidden`).
  - `SeoulCardCarousel({ cards, uiLanguage, messages })`: 카드가 0장이면 `null`. 현재 번호는 `index % cards.length` 로 읽는다(언어 전환으로 장수가 바뀌어도 범위를 벗어나지 않게). 6초마다 다음 카드(`setTimeout` 체인, 점을 누르면 그 카드부터 다시), **모션 줄이기면 자동으로 넘기지 않는다**(점으로만 이동). 점은 `button`(`aria-label`=`formatCardDotLabel`, `aria-current`). 사진은 `<img>`(`referrerPolicy="no-referrer"`, 불러오기 실패하면 그 카드의 사진을 숨김, 기존 `PlaceCards.tsx` 방식), 행사는 종류 표시·이름·기간(`toSeoulCardPeriod`)·장소, 가볼 만한 곳은 종류 표시·이름·소개. 카드는 링크·버튼이 아니다.
  - `AnalysisLoading({ stages, chips, isWaitingForMorePlaces, cards, uiLanguage, messages }): JSX`: 꽃 + 제목(`headings[toActiveStageKey(stages)]`) + `introText` + `WaitingProgress` + `FoundPlaceChips` + `SeoulCardCarousel`. `activeSeconds` 는 상태 `{ stageKey, seconds }` 로 두고 1초마다 올리며, 현재 진행 중 단계 키와 `stageKey` 가 다르면 0 으로 읽는다(단계가 바뀐 순간 막대가 튀지 않게). 타이머는 효과에서 `setInterval` 로만 돌린다.

- [ ] **Step 1: 문구 추가** — `WaitingMessages` 타입과 한국어·영어 값을 만들고 `TravelerMessages` 에 `waiting` 으로 연결(영어 파일은 import 한 줄 + 속성 한 줄). 타입 검사로 빠진 키가 드러나게 한다.
- [ ] **Step 2: 훅 구현** — `useSceneReveal`, `useSeoulCards`.
- [ ] **Step 3: 컴포넌트 구현** — `WaitingProgress`, `FoundPlaceChips`, `SeoulCardCarousel` 을 시안(`/Users/chuseok22/Workspace/contests/seoul-promptthon/seoul-promptthon-2026/taste/loading-variations/index.html`)의 모양으로. 시안의 px·hex 값은 토큰·rem 으로 바꾼다(`bg-surface-muted`, `bg-accent`, `bg-brand`, `text-text-muted`, `rounded-card`, `rounded-full`, `animate-*` 는 Global Constraints 의 기존 것만). 사진 위 글자는 `text-on-photo`.
- [ ] **Step 4: 화면 교체** — `AnalysisLoading` 을 새 구성으로 바꾸고 `AnalysisResultView` 에서: `hasSceneStage = 기존 hasSceneStep 규칙(isReadingScenes || (isRunning && isYouTubeLink)) || reveal.isRevealing`(연출 중에도 3단계가 유지되게), `isWaiting = isRunning || isReadingScenes || reveal.isRevealing`, `useSeoulCards(uiLanguage, isWaiting)`. 단계는 `toWaitingStages`, 칩은 글 분석 중(`isRunning`)에는 `places: null`, 그 뒤에는 `completed.analysis.places` 로 `toFoundPlaceChips`. `isWaitingForMorePlaces` = 단계 중 `done` 이 아닌 것이 하나라도 있을 때. 영상 제목·"영상 열기"·지난 시간·단계 7줄·`hint` 는 쓰지 않는다. 이전 파일(`WaitingStepList.tsx`, `SeoulFactsCarousel.tsx`)과 위 목록의 쓰지 않게 된 문구 키를 지운다.
- [ ] **Step 5: 전체 확인** — Run (모두 `frontend` 에서): `npm test` / `npm run lint` / `npm run build` / Expected: 모두 통과(`sourceRules` 의 300줄 한도 포함, 새 경고 없음).

### Task 6: 화면 확인과 마무리

**Files:** 없음(확인만, 필요한 수정은 해당 파일에)

- [ ] **Step 1: 백엔드 전체** — Run: `cd backend && ./gradlew test` / Expected: PASS.
- [ ] **Step 2: 화면 확인** — 모의 API(`NEXT_PUBLIC_USE_MOCK_API=1 npm run dev`)로 대기 화면을 1440 폭과 390 폭에서 캡처해 시안 A 와 같은 구성인지 본다(막대·3단계·찾은 곳·카드, 사진 있는 카드와 없는 카드, 가로 넘침 없음). 모의 응답이 너무 빨라 대기 화면이 안 보이면 로컬에서만 지연을 더해 확인하고 그 지연은 남기지 않는다. 영어 화면과 카드 0장(모의에서 빈 배열) 상태, 연출(장면에서 발견 칩이 하나씩 뜬 뒤 결과로 넘어감)도 본다.
- [ ] **Step 3: 실제 데이터 확인(읽기 전용)** — 로컬 백엔드를 `backend/.env` 의 값으로 띄워(운영에는 쓰기 없이 조회만) `GET /api/seoul-cards?language=ko` 와 `?language=en` 이 6장(행사 4·가볼 만한 곳 2, 사진 주소 포함)을 돌려주는지 본다. 비밀값은 출력하지 않는다. 띄우지 못하면 이유를 보고하고 단위 테스트 결과로 갈음하지 말고 남은 위험으로 적는다.
- [ ] **Step 4: 정리** — `git status` 로 의도하지 않은 파일(캡처, 임시 지연)이 없는지, 쓰지 않는 코드·문구가 없는지 확인한다.
