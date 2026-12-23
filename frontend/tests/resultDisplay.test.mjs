import assert from "node:assert/strict";
import { test } from "node:test";
import { toDisplayCategoryName } from "../src/features/traveler/toResultCards.ts";
import { applyStepEvent, createInitialStepViews, toStepViewsFromPipelineSteps } from "../src/features/traveler/pipelineStepViews.ts";
import { toFoundPlaceChips } from "../src/features/traveler/toFoundPlaceChips.ts";
import { toMatchDecisionStepFacts } from "../src/features/traveler/toMatchDecisionStepFacts.ts";
import { toOpeningHoursLines } from "../src/core/toOpeningHoursLines.ts";
import { toRawDataRows } from "../src/core/toRawDataRows.ts";
import { removeSessionSnapshot } from "../src/core/sessionSnapshot.ts";
import { toCleanVideoTitle } from "../src/features/traveler/toCleanVideoTitle.ts";
import { toStepDetailText } from "../src/features/traveler/toStepDetailText.ts";
import { stepDetailMessagesEnglish } from "../src/i18n/stepDetailMessagesEnglish.ts";
import { stepDetailMessagesKorean } from "../src/i18n/stepDetailMessagesKorean.ts";
import { splitVisibleSafetyCards, toSafetyCards, toSafetyFacilityIconName } from "../src/features/traveler/toSafetyCards.ts";
import { toSeoulCardPeriod } from "../src/features/traveler/toSeoulCardPeriod.ts";
import { parseSubwayInfo, splitTransitCards, toTransitCards } from "../src/features/traveler/toTransitCards.ts";
import { toCleanEventTitle, toEventPeriodText, toNowEvents } from "../src/features/traveler/toNowEvents.ts";
import { toNowModel } from "../src/features/traveler/toNowModel.ts";
import { toPlaceKind } from "../src/core/placeKind.ts";

// displayCategoryName
{
// 분류 표시 방어: 코드는 숨기고 이름은 첫 구간만

test("분류 코드(FD, EV, VE)는 숨긴다", () => {
  for (const code of ["FD", "EV", "VE", "ZZZ"]) assert.equal(toDisplayCategoryName(code), undefined);
});

test("이미 이름인 값은 첫 구간만 보인다", () => {
  assert.equal(toDisplayCategoryName("축제-문화/예술"), "축제");
  assert.equal(toDisplayCategoryName("음식"), "음식");
  assert.equal(toDisplayCategoryName("Food"), "Food");
});

test("빈 값은 숨긴다", () => {
  assert.equal(toDisplayCategoryName(null), undefined);
  assert.equal(toDisplayCategoryName(" "), undefined);
});
}

// foundPlaceChips
{
// 대기 화면에서 찾은 장소 칩: S2 이름 > 결과 장소로 바뀌어도 같은 이름은 같은 key

const stepViewsWithPlaceNames = (placeNames) =>
  applyStepEvent(createInitialStepViews(), {
    step: "S2",
    status: "COMPLETED",
    detailFacts: { placeNames },
  });
const place = (placeMentionId, displayName) => ({ placeMentionId, displayName });
const noScenePlaces = new Set();

test("S2 이름 정리", () => {
  const chips = toFoundPlaceChips({
    stepViews: stepViewsWithPlaceNames(["광장시장", "  익선동 한옥거리 ", "", "광장시장"]),
    places: null,
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  assert.deepEqual(
    chips.map((chip) => chip.name),
    ["광장시장", "익선동 한옥거리"],
  );
  assert.ok(chips.every((chip) => chip.isFromScene === false));
  assert.deepEqual(
    chips.map((chip) => chip.key),
    ["name-광장시장", "name-익선동 한옥거리"],
  );
});

test("대소문자만 다른 S2 이름은 하나만", () => {
  const chips = toFoundPlaceChips({
    stepViews: stepViewsWithPlaceNames(["Cafe Onion", "cafe onion"]),
    places: null,
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  assert.deepEqual(chips.map((chip) => chip.name), ["Cafe Onion"]);
});

test("이름이 없으면 빈 목록", () => {
  assert.deepEqual(
    toFoundPlaceChips({
      stepViews: createInitialStepViews(),
      places: null,
      scenePlaceIds: noScenePlaces,
      visibleSceneCount: 0,
    }),
    [],
  );
});

test("장면 장소는 보이는 개수만큼", () => {
  const chips = toFoundPlaceChips({
    stepViews: createInitialStepViews(),
    places: [place(1, "A"), place(2, "B"), place(3, "C")],
    scenePlaceIds: new Set([2, 3]),
    visibleSceneCount: 1,
  });
  assert.deepEqual(chips.map((chip) => chip.name), ["A", "B"]);
  assert.deepEqual(chips.map((chip) => chip.isFromScene), [false, true]);
});

test("연출 전", () => {
  const chips = toFoundPlaceChips({
    stepViews: createInitialStepViews(),
    places: [place(1, "A"), place(2, "B")],
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  assert.equal(chips.length, 2);
  assert.ok(chips.every((chip) => chip.isFromScene === false));
});

test("결과 장소는 중복을 그대로 두고 key 만 구분", () => {
  const chips = toFoundPlaceChips({
    stepViews: createInitialStepViews(),
    places: [place(7, "광장시장"), place(9, "광장시장")],
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  assert.equal(chips.length, 2);
  assert.notEqual(chips[0].key, chips[1].key);
  assert.equal(chips[0].key, "name-광장시장");
  assert.equal(chips[1].key, "name-광장시장-9");
});

test("같은 이름이면 전환 때 key 유지", () => {
  const nameChips = toFoundPlaceChips({
    stepViews: stepViewsWithPlaceNames(["광장시장"]),
    places: null,
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  const placeChips = toFoundPlaceChips({
    stepViews: createInitialStepViews(),
    places: [place(3, "광장시장")],
    scenePlaceIds: noScenePlaces,
    visibleSceneCount: 0,
  });
  assert.equal(nameChips[0].key, placeChips[0].key);
});
}

// matchDecisionStepFacts
{
// 판정 과정 4단계 줄 값 검사: 후보 수와 선택 수

const candidate = (isChosen) => ({
  contentId: "c",
  title: "t",
  address: null,
  source: "VECTOR",
  similarity: 0.5,
  isChosen,
});

test("counts candidates and chosen ones", () => {
  assert.deepEqual(
    toMatchDecisionStepFacts([candidate(true), candidate(false), candidate(false)]),
    { candidateCount: 3, chosenCount: 1, hasChosen: true },
  );
});

test("no chosen candidate is reported as such", () => {
  assert.deepEqual(toMatchDecisionStepFacts([candidate(false)]), {
    candidateCount: 1,
    chosenCount: 0,
    hasChosen: false,
  });
});
}

// openingHoursLines
{
// 영업시간 줄 나누기 검사: 항목 경계 분리, 한 줄 유지, 빈 값

test("glued items split into lines", () => {
  assert.deepEqual(toOpeningHoursLines("[화요일~금요일]- 11:00~23:00- 준비 시간 15:00~17:00"), [
    "[화요일~금요일]",
    "11:00~23:00",
    "준비 시간 15:00~17:00",
  ]);
  assert.deepEqual(toOpeningHoursLines("[평일] 10:00~20:00 [주말] 10:00~18:00"), ["[평일] 10:00~20:00", "[주말] 10:00~18:00"]);
});

test("spaced dash items split, time ranges stay", () => {
  assert.deepEqual(toOpeningHoursLines("[평일] - 11:30~21:30 - 준비시간 15:00~17:00"), [
    "[평일]",
    "11:30~21:30",
    "준비시간 15:00~17:00",
  ]);
  assert.deepEqual(toOpeningHoursLines("[평일] 08:00 - 22:00"), ["[평일] 08:00 - 22:00"]);
});

test("single line stays whole, time ranges are not split", () => {
  assert.deepEqual(toOpeningHoursLines("매일 11:00 - 23:00"), ["매일 11:00 - 23:00"]);
  assert.deepEqual(toOpeningHoursLines("09:00-18:00"), ["09:00-18:00"]);
});

test("existing line breaks are kept", () => {
  assert.deepEqual(toOpeningHoursLines("월~금 09:00~18:00\n토 10:00~14:00"), ["월~금 09:00~18:00", "토 10:00~14:00"]);
});

test("empty values give no lines", () => {
  assert.deepEqual(toOpeningHoursLines(""), []);
  assert.deepEqual(toOpeningHoursLines(null), []);
  assert.deepEqual(toOpeningHoursLines(undefined), []);
  assert.deepEqual(toOpeningHoursLines("  - "), []);
});
}

// rawDataRows
{
// "전체 데이터": 있는 값만 경로 라벨로

test("every present value becomes a labelled row and empty values are skipped", () => {
  const rows = toRawDataRows({ id: "a", score: 0, isFree: false, address: null, tags: [], lines: ["1", "2"], places: [{ title: "가" }] });
  assert.deepEqual(rows, [
    { label: "id", valueText: "a" },
    { label: "score", valueText: "0" },
    { label: "isFree", valueText: "false" },
    { label: "lines", valueText: "1, 2" },
    { label: "places[0].title", valueText: "가" },
  ]);
  assert.deepEqual(toRawDataRows({ cityNow: null, transit: undefined }), []);
});
}

// resultDisplayLogic
{
// 결과 화면 표시 로직 검사: 단계 요약 문장(언어 중립 값 > 화면 언어), 영상 제목 정리, 건너뛴 단계, 보관 결과 지우기

const pipelineStep = (overrides) => ({
  step: "S1",
  label: "Collect video text",
  durationMilliseconds: 120,
  callCount: 1,
  resultCount: 1,
  inputTokens: null,
  outputTokens: null,
  isSuccess: true,
  detail: "46 characters of video text",
  ...overrides,
});

test("step detail is written in the screen language from language-neutral facts", () => {
  assert.equal(
    toStepDetailText({ characterCount: 46, hasThumbnail: true }, "46 characters of video text, thumbnail", stepDetailMessagesKorean),
    "영상 글 46자 읽음 · 썸네일 포함",
  );
  assert.equal(
    toStepDetailText({ placeNames: ["감꽃당", "경복궁", "광장시장"], placeCount: 3 }, null, stepDetailMessagesEnglish),
    "3 places: 감꽃당, 경복궁, 광장시장",
  );
  assert.equal(
    toStepDetailText({ candidateCount: 15, retrievalMode: "HYBRID" }, "15 candidates (HYBRID)", stepDetailMessagesEnglish),
    "15 official candidates · meaning + keyword search",
  );
  assert.equal(
    toStepDetailText({ matchedCount: 3, placeCount: 3 }, null, stepDetailMessagesEnglish),
    "3 of 3 matched",
  );
  assert.equal(
    toStepDetailText({ liveCount: 2, sampleCount: 0 }, "2 live, 0 demo", stepDetailMessagesEnglish),
    "crowd: 2 live",
  );
});

test("sample crowd counts from an older saved result are never shown", () => {
  assert.equal(
    toStepDetailText({ liveCount: 0, sampleCount: 3, fallbacks: ["DEMO_CROWD"] }, "0 live, 3 demo; fallback: sample crowd data", stepDetailMessagesKorean),
    undefined,
  );
});

test("step detail names fallbacks once and falls back to server text without facts", () => {
  assert.equal(
    toStepDetailText(
      { candidateCount: 4, retrievalMode: "KEYWORD_ONLY", fallbacks: ["KEYWORD_ONLY_RETRIEVAL"], isTimeLimited: true },
      null,
      stepDetailMessagesKorean,
    ),
    "공식 후보 4건 · 키워드 검색만 · 시간 한도에 맞춰 줄여서 처리",
  );
  assert.equal(
    toStepDetailText({ matchedCount: 1, placeCount: 2, fallbacks: ["RULE_BASED_JUDGE"] }, null, stepDetailMessagesKorean),
    "2곳 중 1곳 일치 · AI 대신 규칙으로 판정",
  );
  assert.equal(toStepDetailText(null, "saved detail", stepDetailMessagesKorean), "saved detail");
  assert.equal(toStepDetailText(undefined, null, stepDetailMessagesKorean), undefined);
  assert.equal(
    toStepDetailText({ placeNames: [], placeCount: 0 }, "no place found", stepDetailMessagesKorean),
    "서울 장소를 찾지 못함",
  );
});

test("video title drops hashtags and is shortened with an ellipsis", () => {
  assert.equal(toCleanVideoTitle("Seoul day 2 #seoul #seoultravel #koreatrip"), "Seoul day 2");
  assert.equal(toCleanVideoTitle("#서울여행 #shorts"), null);
  assert.equal(toCleanVideoTitle(null), null);
  const longTitle = toCleanVideoTitle("가".repeat(120));
  assert.equal(Array.from(longTitle).length, 71);
  assert.ok(longTitle.endsWith("…"));
});

test("steps that never ran are shown as skipped, not completed", () => {
  const stepViews = toStepViewsFromPipelineSteps([
    pipelineStep({ step: "S1" }),
    pipelineStep({ step: "S2", detail: "no place found", resultCount: 0 }),
    pipelineStep({ step: "S3", durationMilliseconds: 0, callCount: 0, resultCount: 0, detail: null }),
  ]);
  assert.deepEqual(
    stepViews.map((view) => view.status),
    ["done", "done", "skipped"],
  );
  assert.equal(stepViews[2].durationMilliseconds, null);
  assert.equal(stepViews[2].resultCount, null);
});

test("stored result can be removed and a storage without removeItem is ignored", () => {
  const storedTextByKey = new Map([["seoulit.lastAnalysis", "{}"]]);
  const storage = {
    getItem: (key) => storedTextByKey.get(key) ?? null,
    setItem: (key, value) => storedTextByKey.set(key, value),
    removeItem: (key) => storedTextByKey.delete(key),
  };
  removeSessionSnapshot(storage, "seoulit.lastAnalysis");
  assert.equal(storage.getItem("seoulit.lastAnalysis"), null);
  assert.doesNotThrow(() => removeSessionSnapshot(null, "seoulit.lastAnalysis"));
  assert.doesNotThrow(() =>
    removeSessionSnapshot({ getItem: () => null, setItem: () => {} }, "seoulit.lastAnalysis"),
  );
});
}

// safetyFacilityCards
{
// 편의와 안전 카드: 종류 > 아이콘, 종류마다 가까운 순 3곳까지 바로 보임

const messages = { formatWalkMinutes: (minutes) => `걸어서 ${minutes}분`, nearbyFacilityTypeText: { toilet: "화장실", touristInformation: "관광안내소" } };
const sources = { toilet: "서울시 공중화장실", touristInformation: "카카오 지도" };
const details = { formatDistance: (meters) => `${meters}m`, labels: {} };
const facility = (type, name, distanceMeters) => ({ type, name, walkMinutes: 1, distanceMeters });

test("each facility kind has its own icon and an unknown kind falls back to a pin", () => {
  assert.equal(toSafetyFacilityIconName("toilet"), "toilet");
  assert.equal(toSafetyFacilityIconName("touristInformation"), "info");
  assert.equal(toSafetyFacilityIconName("aed"), "mapPin");
});

test("cards are grouped by kind and sorted nearest first", () => {
  const cards = toSafetyCards(
    [facility("touristInformation", "안내소", 50), facility("toilet", "먼 화장실", 300), facility("toilet", "가까운 화장실", 60), facility("bus", "정류장", 10)],
    messages, sources, details,
  );
  assert.deepEqual(cards.map((card) => card.title), ["가까운 화장실", "먼 화장실", "안내소"]);
});

test("only the nearest three of each kind are visible, the rest are folded", () => {
  const toilets = [10, 20, 30, 40, 50].map((meters) => facility("toilet", `화장실${meters}`, meters));
  const cards = toSafetyCards([...toilets, facility("touristInformation", "안내소", 5)], messages, sources, details);
  const { visibleCards, hiddenCards } = splitVisibleSafetyCards(cards);
  assert.deepEqual(visibleCards.map((card) => card.title), ["화장실10", "화장실20", "화장실30", "안내소"]);
  assert.deepEqual(hiddenCards.map((card) => card.title), ["화장실40", "화장실50"]);
});
}

// seoulCardPeriod
{
// 서울 소식 카드 기간 문구: 날짜는 UTC 로 읽어 월·일만 표시

test("ko 기간", () => {
  assert.equal(
    toSeoulCardPeriod("2026-12-11", "2027-01-31", "ko", "상시"),
    "12.11 ~ 1.31",
  );
});

test("en 기간", () => {
  assert.equal(
    toSeoulCardPeriod("2026-12-11", "2027-01-31", "en", "Year-round"),
    "Dec 11 – Jan 31",
  );
});

test("하루", () => {
  assert.equal(toSeoulCardPeriod("2026-12-12", "2026-12-12", "ko", "상시"), "12.12");
});

test("상시", () => {
  assert.equal(toSeoulCardPeriod("2024-08-23", "2029-12-30", "ko", "상시"), "상시");
});

test("없음", () => {
  assert.equal(toSeoulCardPeriod(null, null, "ko", "상시"), null);
  assert.equal(toSeoulCardPeriod("2026-12-12", null, "ko", "상시"), null);
  assert.equal(toSeoulCardPeriod(null, "2026-12-12", "ko", "상시"), null);
});

test("날짜를 읽을 수 없으면 기간 없음 (던지지 않음)", () => {
  for (const uiLanguage of ["ko", "en"]) {
    assert.equal(toSeoulCardPeriod("", "2026-12-12", uiLanguage, "상시"), null);
    assert.equal(toSeoulCardPeriod("2026-12-12", "garbage", uiLanguage, "상시"), null);
    assert.equal(toSeoulCardPeriod("2026-12-11T00:00:00", "2026-12-12", uiLanguage, "상시"), null);
  }
});

test("시작이 끝보다 늦으면 기간 없음", () => {
  assert.equal(toSeoulCardPeriod("2026-12-13", "2026-12-12", "ko", "상시"), null);
});
}

// transitCards
{
// "가는 방법" 카드: 실제 값만, 없는 노선·출구는 생략

test("official subway text becomes line, station and exit", () => {
  assert.deepEqual(parseSubwayInfo("1호선 종로5가역 8번 출구"), { lineNumbers: ["1"], name: "종로5가역", exitNumber: "8", distanceMeters: null });
  assert.deepEqual(parseSubwayInfo("지하철 1호선 종로5가역 8번 출구,  62m"), { lineNumbers: ["1"], name: "종로5가역", exitNumber: "8", distanceMeters: 62 });
  assert.deepEqual(parseSubwayInfo("Subway Line 1/ 3/ 5  Jongno 3-ga Station  Exit 4 ,    209m"), {
    lineNumbers: ["1", "3", "5"],
    name: "Jongno 3-ga Station",
    exitNumber: "4",
    distanceMeters: 209,
  });
  assert.deepEqual(parseSubwayInfo("걸어서 가까움"), { lineNumbers: [], name: "걸어서 가까움", exitNumber: null, distanceMeters: null });
});

test("official subway line with trailing distance becomes badge, name and distance", () => {
  assert.deepEqual(parseSubwayInfo("Euljiro 4(sa)-ga (2호선, 5호선) 386m\nJongno 5(o)-ga (1호선) 202m"), {
    lineNumbers: ["2", "5"],
    name: "Euljiro 4(sa)-ga",
    exitNumber: null,
    distanceMeters: 386,
  });
  const [card] = toTransitCards(null, [], "Jongno 5(o)-ga (1호선) 202m");
  assert.deepEqual([card.name, card.lineNumbers, card.distanceMeters, card.isFoundationSource], ["Jongno 5(o)-ga", ["1"], 202, true]);
});

test("bike station number prefix is dropped and facility cards are not the foundation source", () => {
  const [card] = toTransitCards({ status: "ok", bikeStations: [{ name: "453. 종로오가 지하쇼핑센터 14번출구", distanceMeters: 100, availableBikes: 7, totalRacks: 10 }] }, [], null);
  assert.deepEqual([card.name, card.isLive, card.isFoundationSource], ["종로오가 지하쇼핑센터 14번출구", true, false]);
  const [facilityCard] = toTransitCards(null, [{ type: "bus", name: "창덕궁 앞", walkMinutes: 3, distanceMeters: 160 }], null);
  assert.equal(facilityCard.isFoundationSource, false);
});

test("subway arrivals are ignored: walking time and exit are merged into one station card without arrival rows", () => {
  const cards = toTransitCards(
    { status: "ok", subwayArrivals: [{ station: "종로5가", line: "1", direction: "시청 방면", message: "3분 후 도착" }] },
    [{ type: "subway", name: "종로5가역", walkMinutes: 3, distanceMeters: 180 }],
    "1호선 종로5가역 8번 출구",
  );
  assert.equal(cards.length, 1);
  assert.deepEqual(
    [cards[0].lineNumbers, cards[0].exitNumber, cards[0].walkMinutes, cards[0].isLive, "rows" in cards[0]],
    [["1"], "8", 3, false, false],
  );
});

test("nothing is invented without data", () => {
  assert.deepEqual(toTransitCards(null, [], null), []);
  const [card] = toTransitCards(null, [{ type: "bus", name: "창덕궁 앞", walkMinutes: 3, distanceMeters: 160 }], null);
  assert.deepEqual([card.isLive, card.lineNumbers, card.exitNumber], [false, [], null]);
});

test("every card is kept, first one per mode leads, zero inventory is preserved", () => {
  const cards = toTransitCards({
    status: "ok",
    subwayArrivals: [
      { station: "동대문", line: "4", direction: null, message: "곧 도착" },
      { station: "종로5가", line: "1", direction: "시청 방면", message: "3분 후 도착" },
    ],
    busStops: [
      { name: "광장시장", distanceMeters: 80, arrivals: [{ route: "101", routeType: "간선", firstArrival: "4분 후 도착" }] },
      { name: "종로5가", distanceMeters: 120, arrivals: [] },
    ],
    bikeStations: [{ name: "종로5가역 대여소", distanceMeters: 100, availableBikes: 0, totalRacks: 15 }],
    parkingLots: [{ name: "시장 주차장", distanceMeters: 200, capacity: 120, parkedCount: 23 }],
  }, [], "1호선 종로5가역 8번 출구");

  assert.deepEqual(cards.map((card) => card.kind), ["subway", "bus", "bike", "parking", "subway", "bus"]);
  assert.equal(cards[0].name, "종로5가");
  assert.deepEqual([cards[1].isLive, "rows" in cards[1]], [false, false]);
  assert.deepEqual([cards[2].availableBikes, cards[2].bikeCapacity], [0, 15]);
  assert.deepEqual([cards[3].parkedCount, cards[3].parkingCapacity, cards[3].parkingFee], [23, 120, undefined]);
});

test("station names are matched exactly, so Seoul Forest never takes Seoul Station's exit", () => {
  const cards = toTransitCards(
    null,
    [{ type: "subway", name: "서울숲역", walkMinutes: 4, distanceMeters: 300 }],
    "1호선 서울역 2번 출구",
  );
  const forest = cards.find((card) => card.name === "서울숲역");
  assert.equal(forest?.exitNumber ?? null, null);
  assert.deepEqual(forest?.lineNumbers ?? [], []);
  // 재단 안내 역은 별도 카드로 맨 앞에 남음
  assert.equal(cards[0].name, "서울역");
});

test("bus stop number is kept and arrivals are dropped", () => {
  const [card] = toTransitCards({
    status: "ok",
    busStops: [{ name: "광장시장", stopNumber: "01915", distanceMeters: 40, arrivals: [{ route: "TOUR11", direction: "동대문", firstArrival: "3분", secondArrival: "9분" }] }],
  }, [], null);
  assert.deepEqual([card.stopNumber, card.isLive, "rows" in card], ["01915", false, false]);
});

const sampleCard = (kind, name) => ({ kind, name, lineNumbers: [], exitNumber: null, walkMinutes: null, distanceMeters: null, isLive: false, isFoundationSource: false });
const toNames = (cards) => cards.map((card) => card.name);

test("split: subway 2 + bus 1 + bike 1 are primary, the rest fold", () => {
  const cards = [
    sampleCard("subway", "S1"), sampleCard("bus", "B1"), sampleCard("bike", "K1"), sampleCard("parking", "P1"),
    sampleCard("subway", "S2"), sampleCard("subway", "S3"), sampleCard("bus", "B2"), sampleCard("bike", "K2"),
  ];
  const { primaryCards, foldedCards } = splitTransitCards(cards);
  assert.deepEqual(toNames(primaryCards), ["S1", "S2", "B1", "K1"]);
  assert.deepEqual(toNames(foldedCards), ["P1", "S3", "B2", "K2"]);
});

test("split: single subway, no bike", () => {
  const { primaryCards, foldedCards } = splitTransitCards([sampleCard("subway", "S1"), sampleCard("bus", "B1")]);
  assert.deepEqual(toNames(primaryCards), ["S1", "B1"]);
  assert.deepEqual(foldedCards, []);
});

test("split: parking only keeps the first parking visible", () => {
  const { primaryCards, foldedCards } = splitTransitCards([sampleCard("parking", "P1"), sampleCard("parking", "P2")]);
  assert.deepEqual([toNames(primaryCards), toNames(foldedCards)], [["P1"], ["P2"]]);
  assert.deepEqual(splitTransitCards([]), { primaryCards: [], foldedCards: [] });
});
}

// nowEvents
{
// 지금 상황 카드: 행사 제목 접두어 정리, 기간 표기, 대표 행사, AI 안내 결합

const today = new Date(2026, 11, 12);

test("organization prefix in square brackets is removed, the rest stays", () => {
  assert.equal(toCleanEventTitle("[서울시] 2026년 서울청년문화패스 신청자 모집"), "2026년 서울청년문화패스 신청자 모집");
  assert.equal(toCleanEventTitle("[서울시][문화] 야간 산책"), "야간 산책");
  assert.equal(toCleanEventTitle("【서울문화재단】 겨울 축제"), "겨울 축제");
  assert.equal(toCleanEventTitle("겨울 [특별] 축제"), "겨울 [특별] 축제");
  assert.equal(toCleanEventTitle("[서울시]"), "[서울시]");
  assert.equal(toCleanEventTitle("(재)서울문화재단 공연"), "(재)서울문화재단 공연");
});

test("event period becomes a short range, today for a one-day event", () => {
  assert.equal(toEventPeriodText("2026-12-01~2026-12-31", "오늘", today), "12.01 ~ 12.31");
  assert.equal(toEventPeriodText("2026-12-12", "오늘", today), "오늘");
  assert.equal(toEventPeriodText("2026-12-20", "오늘", today), "12.20");
  assert.equal(toEventPeriodText("2026-12-20~2027-01-10", "오늘", today), "12.20 ~ 2027.01.10");
  assert.equal(toEventPeriodText("상시 운영", "오늘", today), "상시 운영");
  assert.equal(toEventPeriodText(null, "오늘", today), null);
});

test("now events keep the count, show at most two, and prefer live events", () => {
  const live = [
    { name: "[서울시] 행사 A", period: "2026-12-01~2026-12-31", place: null, url: null, isPaid: "N" },
    { name: "행사 B", period: null, place: null, url: null, isPaid: "Y" },
    { name: "행사 C", period: null, place: null, url: null },
  ];
  // 오늘 날짜에 기대지 않도록 기준 시각을 행사 날짜로 고정
  // (UTC 12시: 서울 21시이고, 테스트를 돌리는 기기 시간대가 UTC-12~UTC+11이면 그 날짜도 12월 12일)
  const now = new Date("2026-12-12T12:00:00Z");
  const result = toNowEvents(live, [{ title: "주변 행사", address: null, venue: null, walkMinutes: null }], "오늘", now);
  assert.equal(result.count, 3);
  assert.deepEqual(result.events.map((event) => [event.title, event.isFree]), [["행사 A", true], ["행사 B", false]]);
  const nearby = toNowEvents(null, [{ title: "[구청] 걷기 행사", isFree: true, startsOn: "2026-12-12", endsOn: "2026-12-12", address: null, venue: null, walkMinutes: null }], "오늘", now);
  assert.deepEqual(nearby.events, [{ title: "걷기 행사", period: "오늘", isFree: true }]);
  assert.deepEqual(toNowEvents([], [], "오늘", now), { count: 0, events: [] });
});

const liveCityNow = {
  status: "ok",
  areaName: "명동 관광특구",
  crowd: { level: "여유", message: "원문", measuredAt: "2026-12-12 14:10", forecasts: [], populationMinimum: "7500", populationMaximum: "8000" },
  weather: { observedAt: "2026-12-12 14:00", temperature: "3.0", precipitationMessage: "원문" },
  air: { grade: "좋음", pm25: "18", measuredAt: "2026-12-12 14:00", station: null },
};

test("AI guide is attached only to live values and the original values stay", () => {
  const guide = { crowd: "한산해요", weather: null, air: "공기가 맑아요" };
  const model = toNowModel(liveCityNow, null, null, { nowGuide: guide });
  assert.equal(model.crowd.guide, "한산해요");
  assert.equal(model.weather.guide, null);
  assert.equal(model.air.guide, "공기가 맑아요");
  assert.deepEqual(model.crowd.populationRange, ["7500", "8000"]);
  assert.equal(model.crowd.message, "원문");
  // 안내가 없거나 실시간이 아니면 원문 그대로
  assert.equal(toNowModel(liveCityNow, null, null).crowd.guide, null);
  const fallback = toNowModel(null, { dataSource: "LIVE", congestionLevel: "보통", areaName: "a", distanceMeters: 1 }, null, { nowGuide: guide });
  assert.equal(fallback.crowd.guide, null);
});
}

// placeKind
{
// 장소 세분류 판정 검사: 지도 업종 > 이름 > 분류 코드 순서

test("map business type wins over the data category", () => {
  assert.equal(toPlaceKind({ category: "restaurant", businessType: "음식점 > 카페" }), "cafe");
  assert.equal(toPlaceKind({ category: null, businessType: "음식점 > 술집 > 호프" }), "bar");
  assert.equal(toPlaceKind({ category: null, businessType: "여행 > 관광,명소 > 문화유적 > 고궁,궁" }), "heritage");
});

test("a clear name refines a broad category", () => {
  assert.equal(toPlaceKind({ category: "shopping", name: "광장시장" }), "market");
  assert.equal(toPlaceKind({ category: "attraction", name: "서울숲" }), "nature");
  assert.equal(toPlaceKind({ category: "attraction", name: "N서울타워" }), "view");
});

test("a restaurant name does not turn into another kind", () => {
  assert.equal(toPlaceKind({ category: "restaurant", name: "시장 칼국수" }), "restaurant");
  assert.equal(toPlaceKind({ category: "restaurant", name: "별다방 커피" }), "cafe");
});

test("unknown codes fall back to a generic place", () => {
  assert.equal(toPlaceKind({ category: "zzz" }), "place");
  assert.equal(toPlaceKind({ category: null }), "place");
});
}

// 화면 언어 제목·지하철·카드 제목·영업시간 표시 (#321)
import { toLocalizedPlaceName } from "../src/features/traveler/toLocalizedPlaceName.ts";
import { toOfficialSubwayStations, pickSubwayInfoText } from "../src/features/traveler/toOfficialSubwayStations.ts";
import { toCardTitle } from "../src/features/traveler/toResultCards.ts";
import { toOpeningHoursDisplayLine } from "../src/core/toOpeningHoursLines.ts";
import { LONG_WAIT_NOTICE_DELAY_MILLISECONDS, shouldShowLongWaitNotice } from "../src/features/traveler/longWaitNotice.ts";

test("화면 언어 제목이 있으면 그것, 없으면 저장된 이름", () => {
  const place = { displayName: "北村韓屋村", official: { extras: { titles: [{ language: "en", title: "Bukchon Hanok Village" }] } } };
  assert.equal(toLocalizedPlaceName(place, "en"), "Bukchon Hanok Village");
  assert.equal(toLocalizedPlaceName(place, "fr"), "北村韓屋村");
  assert.equal(toLocalizedPlaceName({ displayName: "A", official: null }, "en"), "A");
});

test("지하철 안내는 노선 표기를 번호로 빼고 같은 역은 한 번만", () => {
  const stations = toOfficialSubwayStations("アングク (3호선) 301m\nチョンノサムガ (1호선, 3호선, 5호선) 925m\nアングク (3호선) 301m");
  assert.deepEqual(stations, [
    { lineNumbers: ["3"], stationText: "アングク 301m" },
    { lineNumbers: ["1", "3", "5"], stationText: "チョンノサムガ 925m" },
  ]);
  assert.equal(pickSubwayInfoText("공식", "재단", false), "공식");
  assert.equal(pickSubwayInfoText(null, "재단", false), "");
  assert.equal(pickSubwayInfoText(null, "재단", true), "재단");
});

test("카드 제목 앞 대괄호 접두사 제거", () => {
  assert.equal(toCardTitle("[사후면세점] 올리브영"), "올리브영");
  assert.equal(toCardTitle("[事後免税店]ABC"), "ABC");
  assert.equal(toCardTitle("[only]"), "[only]");
});

test("영업시간 요일 대괄호 제거", () => {
  assert.equal(toOpeningHoursDisplayLine("[평일] 11:00-21:00"), "평일 11:00-21:00");
});

test("대기 안내는 20초부터", () => {
  assert.equal(shouldShowLongWaitNotice(LONG_WAIT_NOTICE_DELAY_MILLISECONDS - 1000), false);
  assert.equal(shouldShowLongWaitNotice(20_000), true);
});

// MCP 도구 표시 (#194): 응답 값에서 정한 도구만, 9개 언어 문구
{
const { toPlaceMcpTools, toSectionMcpTools, MCP_FLOW_STEPS, NEARBY_SECTION_TOOL_NAMES, SEOULIT_DATA_TOOL_NAMES, toMcpRequestExamples, toCurlExample } =
  await import("../src/features/traveler/mcpToolSources.ts");
const { mcpMessagesByLanguage } = await import("../src/i18n/mcpMessages.ts");

const matchedPlace = { matchStatus: "MATCHED", official: { title: "경복궁" }, verifiedSources: ["visitSeoul"] };

test("확정된 장소는 대조 > 공식 상세, 재단 안내를 불러온 뒤에만 재단 도구", () => {
  assert.deepEqual(toPlaceMcpTools(matchedPlace, false), ["match_place", "get_place"]);
  assert.deepEqual(toPlaceMcpTools(matchedPlace, true), ["match_place", "get_place", "get_official_info"]);
});

test("확정되지 않은 장소는 대조 도구만, 대조 기록이 없는 예전 결과는 도구 표시 없음", () => {
  assert.deepEqual(toPlaceMcpTools({ matchStatus: "UNMATCHED", official: null, verifiedSources: [] }, true), ["match_place"]);
  assert.deepEqual(toPlaceMcpTools({ matchStatus: "MATCHED", official: { title: "x" } }, true), []);
  assert.deepEqual(toPlaceMcpTools({ matchStatus: "MATCHED", official: { title: "x" }, verifiedSources: null }, true), []);
});

test("구역 도구는 값이 있는 출처만 (지금 상황·교통이 없으면 빈 목록)", () => {
  const empty = toSectionMcpTools({ hasCityNow: false, hasLiveTransit: false, hasNearbyEvents: false, hasCityNowEvents: false });
  assert.deepEqual(empty.now, []);
  assert.deepEqual(empty.directions, []);
  assert.deepEqual(empty.events, []);
  assert.deepEqual(empty.safety, ["find_facilities"]);
  const full = toSectionMcpTools({ hasCityNow: true, hasLiveTransit: true, hasNearbyEvents: true, hasCityNowEvents: true });
  assert.deepEqual(full.now, ["get_city_now"]);
  assert.deepEqual(full.directions, ["get_transit"]);
  assert.deepEqual(full.events, ["search_places", "get_city_now"]);
});

test("홈 흐름: 추출은 AI만, 대조·공식 정보는 실제 도구, 모든 도구는 안내 목록 안에", () => {
  assert.deepEqual(MCP_FLOW_STEPS.map((step) => step.stepId), ["extract", "match", "connect"]);
  assert.deepEqual(MCP_FLOW_STEPS[0].toolNames, []);
  for (const toolName of [...MCP_FLOW_STEPS.flatMap((step) => step.toolNames), ...NEARBY_SECTION_TOOL_NAMES]) {
    assert.ok(SEOULIT_DATA_TOOL_NAMES.includes(toolName), toolName);
  }
});

test("복사용 예시: tools/list, 첫 도구 tools/call, 토큰이 필요하면 헤더 자리만", () => {
  const { listRequest, callRequest } = toMcpRequestExamples("extract_places_from_video");
  assert.equal(listRequest.method, "tools/list");
  assert.deepEqual(callRequest.params, { name: "extract_places_from_video", arguments: {} });
  assert.equal(toMcpRequestExamples(null).callRequest, null);
  assert.ok(!toCurlExample("https://example.test/mcp", false).includes("Authorization"));
  assert.ok(toCurlExample("https://example.test/mcp", true).includes("Bearer <token>"));
});

test("MCP 문구는 9개 언어 모두 같은 항목을 빈칸 없이 채운다", () => {
  const languages = Object.keys(mcpMessagesByLanguage);
  assert.equal(languages.length, 9);
  const koreanKeys = Object.keys(mcpMessagesByLanguage.ko).sort();
  for (const language of languages) {
    const messages = mcpMessagesByLanguage[language];
    assert.deepEqual(Object.keys(messages).sort(), koreanKeys, language);
    for (const [key, value] of Object.entries(messages)) {
      if (typeof value === "string") assert.ok(value.trim().length > 0, `${language}.${key}`);
    }
    for (const toolName of SEOULIT_DATA_TOOL_NAMES) assert.ok(messages.toolPurposes[toolName]?.trim(), `${language}.${toolName}`);
    for (const stepId of ["extract", "match", "connect"]) assert.ok(messages.homeSteps[stepId].title.trim(), `${language}.${stepId}`);
    assert.ok(messages.formatToolCount(2).includes("2"), language);
    assert.ok(messages.formatTrailToolCount(3).includes("3"), language);
  }
});
}
