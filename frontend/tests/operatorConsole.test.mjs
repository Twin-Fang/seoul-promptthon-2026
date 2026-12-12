import assert from "node:assert/strict";
import { test } from "node:test";
import { countForeignLanguageVideos, findHighestInterestScore, formatLikeRatio, formatViewCount, listDistinctEvidenceVideos, selectTopPlaceRows, sumTotalViewCount, toInterestIndex, toTopChannels, toTopLanguageCodes, toVisitSeoulStatus } from "../src/features/operator/analysis/analysisData.ts";
import { toDeltaText, toGrowthText, toMultipleLabel, toPeriodChangeText } from "../src/features/operator/areas/areaGrowth.ts";
import { pickVisibleLabelNames } from "../src/features/operator/areas/areaLabelPlacement.ts";
import { toBubbleRadius } from "../src/features/operator/areas/bubbleRadius.ts";
import { collectCategoryNames, filterPlacesByCategory, findAreaTodoEntries, pickDefaultArea, toAreasSubtitle, toCategoryVideoCount, toLinePoints, toMapAreas, toOverviewOrder, findPlaceTodoEntry, toRisingRanking, toTopAreaCategory, toWeeklyTotals } from "../src/features/operator/areas/areaDisplay.ts";
import { toCoOccurringPairs, toLanguageRegionRows } from "../src/features/operator/analysis/placeInsights.ts";
import { isWeeklyReportView, operatorMenuGroups, operatorSettingsMenuEntry, readOperatorView, readTodoListKind, toOperatorViewSearch, toTodoListSearch } from "../src/features/operator/operatorNavigation.ts";
import { buildTodoFilterOptions, filterTodoItems, isTodoFilterActive, paginate, sortTodoItems } from "../src/features/operator/todo/todoFilter.ts";
import { buildTodoSummaryCards, countDaysBetween, countMonthsBetween, findLatestPublishedOn, toLanguageVideoCounts } from "../src/features/operator/todo/todoMetrics.ts";
import { toTodoStatus } from "../src/features/operator/todo/todoStatus.ts";
import { toTodoCsv, toTodoMarkdown } from "../src/features/operator/todo/todoExport.ts";
import { formatCompactViewCount } from "../src/features/operator/todo/todoFormatters.ts";
import { MAXIMUM_PENDING_ANSWER_COUNT, PENDING_RETRY_MILLISECONDS, applyRelatedContentAnswer, applyRelatedContentFailure, pickNextRelatedContentRequest, toRelatedContentView } from "../src/features/operator/todo/relatedContentQueue.ts";
import { TREND_WEEK_COUNT, collectUniqueItems, toTopPlacesByViews, toWeekStart, toWeeklyVideoSeries } from "../src/features/operator/trend/trendData.ts";
import { toDisplayableSections } from "../src/features/operator/trend/briefingTopics.ts";
import { countTodos, toPriorityTodos, toTrendKeyNumbers, toTrendingAreas } from "../src/features/operator/trend/trendSummary.ts";
import { toUsageGroups } from "../src/features/operator/analysis/usageGroups.ts";
import { toKoreanKeywordName } from "../src/features/operator/analysis/keywordLabels.ts";
import { addThousandsSeparatorsToText } from "../src/core/seoulitFormatters.ts";
import { isWeeklyReportEmpty, toAccuracyBars, toCallTargetStats, toKeywordBars, toOverallSuccessRate, toRecentCallPoints, toRecentDailySeries, toRetrievalBars, toTokenSplit, toTopPlaceBars } from "../src/features/dashboard/dashboardChartData.ts";

// operatorAnalysis
{
// 콘텐츠 분석 순수 함수 검사: 100 환산, 거르기·정렬, 조회수 합, 언어 상위, 언어판 비교, 채널 집계

function place(placeKey, overrides = {}) {
  return {
    rank: 1,
    placeKey,
    displayName: placeKey,
    category: "cafe",
    interestScore: 10,
    videoCount: 1,
    submittedCount: 0,
    languageShare: { en: 1 },
    isInVisitSeoul: true,
    missingLanguages: [],
    evidenceVideos: [],
    ...overrides,
  };
}

function video(id, channelTitle, viewCount, extra = {}) {
  return { placeMentionId: id, videoTitle: null, videoUrl: null, channelTitle, evidence: null, source: "COLLECTED", viewCount, isMarkedMismatch: false, analyzedAt: null, ...extra };
}

const allFilter = { category: "all", language: "all", visitSeoul: "all" };

test("관심 지수는 최고 점수를 100 으로 환산한다", () => {
  assert.equal(toInterestIndex(27.4, 27.4), 100);
  assert.equal(toInterestIndex(13.7, 27.4), 50);
  assert.equal(toInterestIndex(5, 0), 0);
  assert.equal(findHighestInterestScore([place("a", { interestScore: 3 }), place("b", { interestScore: 9 })]), 9);
  assert.equal(findHighestInterestScore([]), 0);
});

test("조회수는 만 단위로 줄이고 불일치 표시 영상은 합에서 뺀다", () => {
  assert.equal(formatViewCount(9500), "9,500");
  assert.equal(formatViewCount(810000), "81만");
  assert.equal(formatViewCount(10530000), "1,053만");
  const withVideos = place("a", {
    evidenceVideos: [video(1, "c", 100000), video(2, "c", 50000, { isMarkedMismatch: true }), video(3, "c", null)],
  });
  assert.equal(sumTotalViewCount([withVideos, place("b", { evidenceVideos: [video(4, "d", 20000)] })]), 120000);
});

test("언어 상위는 비중 큰 순으로 자른다", () => {
  assert.deepEqual(toTopLanguageCodes({ en: 0.2, ja: 0.5, zh: 0.2, ru: 0.1 }), ["ja", "en", "zh"]);
  assert.deepEqual(toTopLanguageCodes({ en: 1, ja: 0 }), ["en"]);
});

test("비짓서울 상태는 없음, 번역 필요, 등록됨 순으로 가른다", () => {
  assert.equal(toVisitSeoulStatus(place("a", { isInVisitSeoul: false })), "missing");
  assert.equal(toVisitSeoulStatus(place("a", { missingLanguages: ["ja"] })), "needsTranslation");
  assert.equal(toVisitSeoulStatus(place("a")), "registered");
});

test("거르기와 정렬과 개수 제한", () => {
  const places = [
    place("low", { interestScore: 1, category: "cafe" }),
    place("high", { interestScore: 9, category: "street", languageShare: { ja: 1 }, isInVisitSeoul: false }),
    place("mid", { interestScore: 5, category: "cafe" }),
  ];
  assert.deepEqual(selectTopPlaceRows(places, allFilter).map((row) => row.placeKey), ["high", "mid", "low"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, category: "cafe" }).map((row) => row.placeKey), ["mid", "low"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, language: "ja" }).map((row) => row.placeKey), ["high"]);
  assert.deepEqual(selectTopPlaceRows(places, { ...allFilter, visitSeoul: "missingOnly" }).map((row) => row.placeKey), ["high"]);
  assert.equal(selectTopPlaceRows(places, allFilter, 2).length, 2);
});

test("같은 영상이 여러 장소에 나와도 총 조회수와 근거 영상 수는 한 번만 센다", () => {
  const sharedVideo = video(1, "c", 100, { videoUrl: "https://example.com/v1" });
  const places = [
    place("a", { evidenceVideos: [sharedVideo, video(2, "c", 10, { videoUrl: "https://example.com/v2", isMarkedMismatch: true })] }),
    place("b", { evidenceVideos: [{ ...sharedVideo, placeMentionId: 9 }, video(3, "c", 5, { videoUrl: "https://example.com/v3" })] }),
  ];
  assert.equal(sumTotalViewCount(places), 105);
  assert.equal(listDistinctEvidenceVideos(places).length, 2);
});

test("외국어 영상 수는 한국어·미상을 빼고 기타는 포함한다", () => {
  assert.equal(countForeignLanguageVideos({ ko: 50, unknown: 3, other: 4, EN: 10, ja: 3 }), 17);
  assert.equal(countForeignLanguageVideos({}), 0);
});

test("좋아요 비율은 조회수를 아는 영상만 소수 1자리로, 조회수 1,000 미만이면 -", () => {
  const rich = place("a", { evidenceVideos: [video(1, "c", 1000, { likeCount: 34 }), video(2, "c", null, { likeCount: 500 }), video(3, "c", 1000, { likeCount: 100, isMarkedMismatch: true })] });
  assert.equal(formatLikeRatio(rich), "3.4%");
  assert.equal(formatLikeRatio(place("b", { evidenceVideos: [video(1, "c", 999, { likeCount: 50 })] })), "-");
  assert.equal(formatLikeRatio(place("c", { evidenceVideos: [video(1, "c", 5000)] })), "-");
  assert.equal(formatLikeRatio(place("d")), "-");
});

test("언어권별 인기 장소는 영상 많은 외국어 3개마다 언어 영상 수 순 상위 5곳", () => {
  const report = {
    videoCounts: { total: 100, byLanguage: { ko: 50, unknown: 5, other: 6, en: 20, ja: 10, zh: 5, ru: 4 } },
    topPlaces: [
      place("a", { displayName: "A", videoCount: 10, languageShare: { en: 0.5, ja: 0.2 } }),
      place("b", { displayName: "B", videoCount: 4, languageShare: { en: 0.75 } }),
      place("c", { displayName: "C", videoCount: 2, languageShare: { ko: 1 } }),
    ],
  };
  const rows = toLanguageRegionRows(report);
  assert.deepEqual(rows.map((row) => row.languageCode), ["en", "ja"]);
  assert.deepEqual(rows[0].places, [{ displayName: "A", videoCount: 5 }, { displayName: "B", videoCount: 3 }]);
  assert.deepEqual(rows[1].places, [{ displayName: "A", videoCount: 2 }]);
});

test("한 영상에 같이 나온 장소 짝은 영상 수 순, 같으면 조회수 순이고 불일치 표시는 뺀다", () => {
  const url = (id) => ({ videoUrl: `https://example.com/${id}` });
  const places = [
    place("a", { displayName: "A", evidenceVideos: [video(1, "c", 100, url("v1")), video(2, "c", 50, url("v2")), video(7, "c", 1, { ...url("v7"), isMarkedMismatch: true })] }),
    place("b", { displayName: "B", evidenceVideos: [video(3, "c", 100, url("v1")), video(4, "c", 50, url("v2")), video(8, "c", 1, url("v7"))] }),
    place("c", { displayName: "C", evidenceVideos: [video(5, "c", 100, url("v1")), video(6, "c", 300, url("v9"))] }),
    place("d", { displayName: "D", evidenceVideos: [video(10, "c", 300, url("v9"))] }),
  ];
  const pairs = toCoOccurringPairs(places);
  assert.deepEqual(pairs.map((pair) => [pair.firstPlaceName, pair.secondPlaceName, pair.videoCount, pair.viewCount]), [
    ["A", "B", 2, 150],
    ["C", "D", 1, 300],
    ["A", "C", 1, 100],
    ["B", "C", 1, 100],
  ]);
  assert.equal(toCoOccurringPairs(places, 1).length, 1);
});

test("조회수를 아는 영상이 없는 채널은 0 이 아니라 모름(null)이고 맨 뒤로 간다", () => {
  const places = [place("x", { evidenceVideos: [video(1, "Known", 10), video(2, "Unknown", null)] })];
  assert.deepEqual(toTopChannels(places), [
    { channelTitle: "Known", videoCount: 1, viewCount: 10 },
    { channelTitle: "Unknown", videoCount: 1, viewCount: null },
  ]);
});

test("채널은 영상 수와 조회수 합으로 모으고 같은 영상은 한 번만 센다", () => {
  const sharedVideo = video(1, "A", 100, { videoUrl: "https://example.com/v1" });
  const places = [
    place("x", { evidenceVideos: [sharedVideo, video(2, "B", 500)] }),
    place("y", { evidenceVideos: [{ ...sharedVideo, placeMentionId: 3 }, video(4, null, 900), video(5, "A", 50)] }),
  ];
  assert.deepEqual(toTopChannels(places), [
    { channelTitle: "B", videoCount: 1, viewCount: 500 },
    { channelTitle: "A", videoCount: 2, viewCount: 150 },
  ]);
  assert.equal(toTopChannels(places, 1).length, 1);
});
}

// operatorAreas
{
// 뜨는 지역 화면의 순수 함수 검사: 원 크기, 배수 글, 순위, 분류 필터, 주별 합, 장소 상태, 선 그래프 좌표

const area = (name, videoCount, multiple, isRising, extra = {}) => ({
  name, latitude: 37.5, longitude: 127, videoCount, weeklyVideoCounts: [], recentVideoCount: 0,
  previousVideoCount: 0, multiple, isRising, categoryVideoCounts: {}, places: [],
  aiEstimatedPlaceCount: 0, placeKeys: [], ...extra,
});

test("bubble radius grows with video count, within limits (rem)", () => {
  assert.equal(toBubbleRadius(40, 40), 2.5);
  assert.equal(toBubbleRadius(0, 40), 0.75);
  assert.equal(toBubbleRadius(10, 40), 1.625); // 0.75 + 1.75 * sqrt(10 / 40)
  assert.equal(toBubbleRadius(0, 0), 0.75);
});

test("subtitle uses the server rising multiple", () => {
  assert.match(toAreasSubtitle(2), /이전 4주보다 2배 이상/);
});

test("growth text shows period values, delta and multiple only when previous exists", () => {
  const fresh = { previousVideoCount: 0, recentVideoCount: 17, multiple: 17 };
  const grown = { previousVideoCount: 4, recentVideoCount: 10, multiple: 2.5 };
  assert.equal(toPeriodChangeText(fresh), "이전 4주 0 → 최근 4주 17 (+17)");
  assert.equal(toMultipleLabel(fresh), "새로 등장");
  assert.equal(toGrowthText(fresh), "새로 등장 (+17)");
  assert.equal(toPeriodChangeText(grown), "이전 4주 4 → 최근 4주 10 (+6)");
  assert.equal(toGrowthText(grown), "×2.5 (+6)");
  assert.equal(toDeltaText({ previousVideoCount: 5, recentVideoCount: 2, multiple: 0.4 }), "-3");
  assert.equal(toMultipleLabel({ previousVideoCount: 0, recentVideoCount: 0, multiple: 0 }), "-");
});

test("label placement hides names that overlap higher-priority ones", () => {
  const candidate = (name, x) => ({ name, x, y: 100, radiusPixels: 20, textLength: 3 });
  const names = pickVisibleLabelNames([candidate("a", 100), candidate("b", 110), candidate("c", 300)]);
  assert.deepEqual([...names], ["a", "c"]);
});

test("map drops areas without videos", () => {
  assert.deepEqual(toMapAreas([area("a", 0, 0, false), area("b", 3, 1, false)]).map((a) => a.name), ["b"]);
});

test("ranking lists only rising areas by multiple, at most four", () => {
  const names = toRisingRanking([
    area("flat", 40, 1.0, false), area("a", 5, 2.1, true), area("b", 6, 2.8, true),
    area("c", 7, 2.5, true), area("d", 8, 2.2, true), area("e", 9, 2.0, true),
  ]).map((a) => a.name);
  assert.deepEqual(names, ["b", "c", "d", "a"]);
});

test("overview puts rising first, default area is rank one", () => {
  const areas = [area("flat", 40, 1.0, false), area("a", 5, 2.1, true), area("b", 6, 2.8, true)];
  assert.deepEqual(toOverviewOrder(areas).map((a) => a.name), ["b", "a", "flat"]);
  assert.equal(pickDefaultArea(areas).name, "b");
  assert.equal(pickDefaultArea([area("x", 3, 1, false), area("y", 9, 1, false)]).name, "y");
  assert.equal(pickDefaultArea([]), null);
});

test("categories are ordered by total video count and filter bubble counts", () => {
  const areas = [
    area("a", 9, 1, false, { categoryVideoCounts: { 카페: 2, 음식점: 7 } }),
    area("b", 5, 1, false, { categoryVideoCounts: { 카페: 3, 기타: 2 } }),
  ];
  assert.deepEqual(collectCategoryNames(areas), ["음식점", "카페", "기타"]);
  assert.equal(toCategoryVideoCount(areas[0], null), 9);
  assert.equal(toCategoryVideoCount(areas[0], "카페"), 2);
  assert.equal(toCategoryVideoCount(areas[1], "음식점"), 0);
  assert.deepEqual(toTopAreaCategory(areas[0]), ["음식점", 7]);
  assert.equal(toTopAreaCategory(area("z", 0, 0, false)), undefined);
});

test("places are filtered by category, missing category counts as 기타", () => {
  const places = [
    { placeKey: "1", displayName: "a", category: "카페", videoCount: 3, viewCount: 1 },
    { placeKey: "2", displayName: "b", category: null, videoCount: 2, viewCount: 1 },
  ];
  assert.equal(filterPlacesByCategory(places, null).length, 2);
  assert.deepEqual(filterPlacesByCategory(places, "기타").map((p) => p.placeKey), ["2"]);
  assert.deepEqual(filterPlacesByCategory(places, "카페").map((p) => p.placeKey), ["1"]);
});

test("weekly totals add the same week across areas", () => {
  const totals = toWeeklyTotals([
    area("a", 0, 0, false, { weeklyVideoCounts: [1, 2, 3] }),
    area("b", 0, 0, false, { weeklyVideoCounts: [4, 5, 6] }),
  ]);
  assert.deepEqual(totals, [5, 7, 9]);
  assert.deepEqual(toWeeklyTotals([]), []);
});

const item = (placeKey) => ({ placeKey });
const todos = { newContent: [item("x"), item("y")], verify: [item("z")], translate: [item("x"), item("w")], outdated: [item("o")] };

test("area todos are found by place key in list order", () => {
  const entries = findAreaTodoEntries(todos, ["x", "z"]);
  assert.deepEqual(entries.map((e) => `${e.kind}:${e.item.placeKey}`), ["newContent:x", "verify:z", "translate:x"]);
});

test("place status comes from the first todo list holding the place", () => {
  assert.equal(findPlaceTodoEntry(todos, ["x"])?.kind, "newContent");
  assert.equal(findPlaceTodoEntry(todos, ["z"])?.kind, "verify");
  assert.equal(findPlaceTodoEntry(todos, ["w"])?.kind, "translate");
  assert.equal(findPlaceTodoEntry(todos, ["o"])?.kind, "outdated");
  assert.equal(findPlaceTodoEntry(todos, ["none"]), null);
  assert.equal(findPlaceTodoEntry(todos, ["none", "w", "x"])?.item.placeKey, "w");
});

test("line points span the width, zero sits at the bottom, max at the top", () => {
  const points = toLinePoints([0, 5, 10], 100, 50, 10);
  assert.deepEqual(points, [{ x: 10, y: 40 }, { x: 50, y: 25 }, { x: 90, y: 10 }]);
  assert.deepEqual(toLinePoints([3], 100, 50, 10), [{ x: 50, y: 10 }]);
  assert.equal(toLinePoints([0, 0], 100, 50, 10)[0].y, 40);
});
}

// operatorMenu
{
// 개편된 메뉴 순서와 기존 관리자 북마크의 이동 경로를 검증한다.

const allMenuEntries = [...operatorMenuGroups.flatMap(({ entries }) => entries), operatorSettingsMenuEntry];

test("메뉴는 첫 화면, 비짓서울 콘텐츠, 쇼츠 동향 묶음이고 관리 설정은 따로 둔다", () => {
  assert.deepEqual(operatorMenuGroups.map(({ title, entries }) => [title, entries.map(({ label }) => label)]), [
    [null, ["한눈에 보기"]],
    ["비짓서울 콘텐츠", ["새로 만들기", "번역 보강", "정보 오래됨", "장소 확인"]],
    ["쇼츠 동향", ["뜨는 지역", "쇼츠 분석"]],
  ]);
  assert.equal(operatorSettingsMenuEntry.label, "관리 설정");
  for (const { view } of allMenuEntries) {
    assert.equal(readOperatorView(toOperatorViewSearch(view)), view);
  }
  assert.equal(readOperatorView(""), "trend");
  assert.equal(readOperatorView("?view=unknown"), "trend");
  assert.equal(readOperatorView("?view=constructor"), "trend");
});

test("할 일 목록은 주소로 다시 열리고 기존 주소는 새로 만들기를 연다", () => {
  assert.equal(toTodoListSearch("newContent"), "?view=todo");
  assert.equal(readTodoListKind("?view=todo"), "newContent");
  assert.equal(readTodoListKind("?view=todo&list=unknown"), "newContent");
  for (const kind of ["translate", "outdated", "verify"]) {
    const search = toTodoListSearch(kind);
    assert.equal(readOperatorView(search), "todo");
    assert.equal(readTodoListKind(search), kind);
  }
});

test("이전 메뉴 링크는 관련 화면으로 연다", () => {
  assert.equal(readOperatorView("?view=news"), "trend");
  assert.equal(readOperatorView("?view=festivals"), "areas");
  assert.equal(readOperatorView("?view=legacy"), "analysis");
  for (const view of ["operations", "settings"]) {
    assert.equal(readOperatorView(`?view=${view}`), "tools");
  }
  assert.equal(readOperatorView("?weekStart=2026-12-07"), "analysis");
});

test("주 시작일은 쇼츠 분석·관리 설정 주소에만 추가한다", () => {
  const date = "2026-12-07";
  assert.deepEqual(
    allMenuEntries.map(({ view }) => view).filter(isWeeklyReportView),
    ["analysis", "tools"],
  );
  assert.equal(toOperatorViewSearch("trend", date), "");
  assert.equal(toOperatorViewSearch("todo", date), "?view=todo");
  assert.equal(toOperatorViewSearch("analysis", date), "?view=analysis&weekStart=2026-12-07");
  assert.equal(toOperatorViewSearch("tools", date), "?view=tools&weekStart=2026-12-07");
});
}

// operatorTodo
{
// 운영자 할 일 화면의 순수 함수 검사: 화면 고르기, 거르기, 쪽 나누기, 내려받기 글 만들기

const emptyFilter = {
  searchText: "",
  area: null,
  category: null,
  language: null,
  sortKey: "videoCount",
};

const item = {
  placeKey: "a",
  displayName: "감꽃당",
  names: ["감꽃당", "Gamkkotdang"],
  category: "cafe",
  areaHint: "익선동",
  viewCount: 1200,
  videoCount: 3,
  videoCountByLanguage: { en: 2, ja: 1 },
  why: "영상 3개에 나왔습니다.",
  missingLanguages: ["ru"],
  lastUpdatedOn: "2024-01-02",
  visitSeoulUrl: null,
  isRegistered: false,
  videos: [],
};
const items = [
  item,
  {
    ...item,
    placeKey: "b",
    displayName: "북촌 한옥",
    names: ["북촌 한옥"],
    category: "heritage",
    areaHint: null,
    viewCount: 9000,
    videoCountByLanguage: { zh: 4 },
    missingLanguages: ["ru", "es"],
    isRegistered: true,
  },
  {
    ...item,
    placeKey: "c",
    displayName: "광장시장",
    names: ["광장시장"],
    category: "market",
    viewCount: 500,
    videoCountByLanguage: { en: 1 },
    missingLanguages: ["fr"],
    lastUpdatedOn: "2023-05-06",
  },
];
const keysOf = (list) => list.map((todoItem) => todoItem.placeKey);

test("old report links open the content analysis view", () => {
  assert.equal(readOperatorView("?weekStart=2026-12-07"), "analysis");
  assert.equal(readOperatorView("?view=legacy"), "analysis");
  assert.equal(readOperatorView(""), "trend");
  assert.equal(readOperatorView("?view=areas"), "areas");
  assert.equal(readOperatorView("?view=zzz"), "trend");
});

test("language filter uses video languages in every list", () => {
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, language: "en" })),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, language: "zh" })),
    ["b"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, language: "ru" })),
    [],
  );
});

test("filters combine search text, area and category", () => {
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, searchText: " gamkko " })),
    ["a"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, searchText: "익선" })),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, category: "market" })),
    ["c"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, area: "익선동" })),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(filterTodoItems(items, { ...emptyFilter, area: "성수" })),
    [],
  );
  assert.equal(isTodoFilterActive({ ...emptyFilter, area: "익선동" }), true);
  assert.equal(isTodoFilterActive(emptyFilter), false);
  // 정렬만 바꾼 것은 거르기가 아님
  assert.equal(isTodoFilterActive({ ...emptyFilter, sortKey: "recent" }), false);
});

test("filter options merge spellings of one area and count under the other filters", () => {
  const listItems = [
    { ...item, placeKey: "a", areaHint: "Ikseon", category: "cafe", videoCountByLanguage: { en: 1 } },
    { ...item, placeKey: "b", areaHint: "Ikseon-dong", category: "market", videoCountByLanguage: { en: 2, ja: 0 } },
    { ...item, placeKey: "c", areaHint: "익선동", category: "cafe", videoCountByLanguage: { ja: 1 } },
    { ...item, placeKey: "d", areaHint: "성수동", category: "cafe", videoCountByLanguage: { ja: 1 } },
    { ...item, placeKey: "e", areaHint: " ", category: null, videoCountByLanguage: {} },
  ];
  assert.deepEqual(buildTodoFilterOptions(listItems, emptyFilter).areas, [
    { value: "익선동", itemCount: 3 },
    { value: "성수동", itemCount: 1 },
  ]);
  // 고른 지역 조건에서 남는 수, 지역 자신은 다른 지역으로 바꿀 수 있게 모두 남음
  const areaOptions = buildTodoFilterOptions(listItems, { ...emptyFilter, area: "성수동" });
  assert.equal(areaOptions.areas.length, 2);
  assert.deepEqual(areaOptions.categories, [{ value: "cafe", itemCount: 1 }]);
  assert.deepEqual(areaOptions.languages, [{ value: "ja", itemCount: 1 }]);
  // 이 목록에 없는 값을 골라 둔 채 탭을 바꿔도 선택지에 남음
  assert.deepEqual(buildTodoFilterOptions(listItems, { ...emptyFilter, area: "잠실" }).areas.at(-1), { value: "잠실", itemCount: 0 });
});

test("sort keys order by videos, views or latest video, ties by views", () => {
  const withVideos = [
    { ...item, placeKey: "a", videoCount: 3, viewCount: 100, videos: [{ publishedOn: "2026-12-01" }] },
    { ...item, placeKey: "b", videoCount: 3, viewCount: 900, videos: [{ publishedOn: "2026-12-05" }, { publishedOn: "2026-11-01" }] },
    { ...item, placeKey: "c", videoCount: 7, viewCount: 50, videos: [] },
  ];
  assert.deepEqual(keysOf(sortTodoItems(withVideos, "videoCount")), ["c", "b", "a"]);
  assert.deepEqual(keysOf(sortTodoItems(withVideos, "viewCount")), ["b", "a", "c"]);
  assert.deepEqual(keysOf(sortTodoItems(withVideos, "recent")), ["b", "a", "c"]);
  // 원본 순서는 바뀌지 않음
  assert.deepEqual(keysOf(withVideos), ["a", "b", "c"]);
});

test("page number is clamped to the last page", () => {
  assert.equal(paginate(Array.from({ length: 25 }), 9, 20).page, 2);
  assert.equal(paginate(Array.from({ length: 25 }), 9, 20).pageItems.length, 5);
  assert.equal(paginate(Array.from({ length: 25 }), 0, 20).page, 1);
  assert.equal(paginate([], 1, 20).pageCount, 1);
});

const todoVideo = (publishedOn) => ({ publishedOn });
const baseTodos = {
  periodStart: "2026-09-12",
  periodEnd: "2026-12-12",
  totalVideoCount: 10,
  isVisitSeoulCheckAvailable: true,
  uncheckedPlaceCount: 0,
  newContent: [
    { ...item, placeKey: "n1", videoCount: 6, videos: [todoVideo("2026-12-10")] },
    { ...item, placeKey: "n2", videoCount: 4, videos: [todoVideo("2026-11-01")] },
  ],
  verify: [{ ...item, placeKey: "v1", videos: [todoVideo("2026-12-06")] }],
  translate: [
    { ...item, placeKey: "t1", missingLanguages: ["ja", "ru"], videos: [] },
    { ...item, placeKey: "t2", missingLanguages: ["ru"], videos: [] },
  ],
  outdated: [
    { ...item, placeKey: "o1", lastUpdatedOn: "2025-12-01", videos: [] },
    { ...item, placeKey: "o2", lastUpdatedOn: "2026-06-01", videos: [] },
  ],
};

test("summary cards count this week, 5+ videos, all translation gaps and year-old edits", () => {
  const countOf = (todos) =>
    Object.fromEntries(buildTodoSummaryCards(todos).map((card) => [card.summaryKey, card.count]));
  assert.deepEqual(countOf(baseTodos), {
    newThisWeek: 2,
    manyVideosNotRegistered: 1,
    translationMissing: 2,
    outdatedOverYear: 1,
  });
});

test("summary cards that need the visit seoul comparison are dropped without it", () => {
  const cards = buildTodoSummaryCards({ ...baseTodos, isVisitSeoulCheckAvailable: false });
  assert.deepEqual(cards.map((card) => card.summaryKey), ["newThisWeek"]);
});

test("translation gap card counts every language and lists the top missing languages", () => {
  const card = buildTodoSummaryCards(baseTodos).find((summary) => summary.summaryKey === "translationMissing");
  assert.equal(card.label, "번역 빠진 장소");
  assert.deepEqual(card.missingLanguageCounts, [
    { languageCode: "ru", placeCount: 2 },
    { languageCode: "ja", placeCount: 1 },
  ]);
});

test("summary cards with nothing to do say everything is checked", () => {
  const cards = buildTodoSummaryCards({ ...baseTodos, newContent: [], translate: [], outdated: [] });
  for (const summaryKey of ["manyVideosNotRegistered", "translationMissing", "outdatedOverYear"]) {
    const card = cards.find((summary) => summary.summaryKey === summaryKey);
    assert.equal(card.count, 0);
    assert.equal(card.description, "모두 정상 확인됨");
  }
});

test("derived values: language chips, day and month gaps, latest video", () => {
  assert.deepEqual(toLanguageVideoCounts(item).map((entry) => entry.languageCode), ["en", "ja"]);
  assert.equal(countDaysBetween("2026-12-05", "2026-12-12"), 7);
  assert.equal(countMonthsBetween("2025-10-12", "2026-12-12"), 14);
  assert.equal(findLatestPublishedOn({ videos: [todoVideo("2026-01-02"), todoVideo("2026-03-04")] }), "2026-03-04");
  assert.equal(findLatestPublishedOn({ videos: [] }), null);
});

test("status chip follows the list kind, registration and candidate lookup", () => {
  const ready = { phase: "ready", items: [] };
  assert.equal(toTodoStatus("translate", item, null), "translate");
  assert.equal(toTodoStatus("outdated", item, null), "outdated");
  assert.equal(toTodoStatus("newContent", { ...item, isRegistered: true }, ready), "registered");
  assert.equal(toTodoStatus("newContent", item, { phase: "loading" }), "checking");
  assert.equal(toTodoStatus("newContent", item, ready), "candidate");
  assert.equal(toTodoStatus("newContent", item, { phase: "empty" }), "none");
  assert.equal(toTodoStatus("newContent", item, { phase: "hidden" }), "none");
  assert.equal(toTodoStatus("verify", item, null), "none");
});

test("csv starts with a byte order mark and the agreed columns", () => {
  const csv = toTodoCsv([item]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const [headerLine, rowLine] = csv.slice(1).split("\r\n");
  assert.equal(
    headerLine,
    '"장소","분류","동네","조회수","영상 수","이유","빠진 언어","마지막 수정일"',
  );
  assert.equal(
    rowLine,
    '"감꽃당","cafe","익선동","1200","3","영상 3개에 나왔습니다.","ru","2024-01-02"',
  );
});

test("csv uses the given labelers for category and language names", () => {
  const csv = toTodoCsv([item], {
    toCategoryName: () => "카페",
    toLanguageName: () => "러시아어",
  });
  assert.match(csv, /"카페"/);
  assert.match(csv, /"러시아어"/);
});

test("csv cells cannot start a spreadsheet formula", () => {
  assert.match(
    toTodoCsv([{ ...item, displayName: "=HYPERLINK(1)" }]),
    /"'=HYPERLINK\(1\)"/,
  );
  for (const trigger of ["+1", "-1", "@a", "\tx", "\rx"]) {
    assert.ok(
      toTodoCsv([{ ...item, displayName: trigger }]).includes(`"'${trigger}"`),
    );
  }
});

test("csv doubles quotes and keeps line breaks inside quotes", () => {
  const csv = toTodoCsv([
    { ...item, displayName: 'a"b', why: "첫 줄\n둘째 줄" },
  ]);
  assert.match(csv, /"a""b"/);
  assert.match(csv, /"첫 줄\n둘째 줄"/);
});

test("markdown neutralises pipes, brackets and line breaks", () => {
  const markdown = toTodoMarkdown("새로 만들 콘텐츠", [
    { ...item, displayName: "a|b [x](http://evil) <i>", why: "줄\n바꿈" },
  ]);
  assert.ok(markdown.startsWith("# 새로 만들 콘텐츠\n"));
  assert.match(markdown, /a\\\|b \\\[x\\\]\(http:\/\/evil\) &lt;i>/);
  const tableLines = markdown
    .split("\n")
    .filter((line) => line.startsWith("|"));
  // 머리 줄, 구분 줄, 데이터 1줄
  assert.equal(tableLines.length, 3);
  assert.match(tableLines[2], /줄 바꿈/);
});
}

// operatorTodoDisplay
{
// 운영자 할 일 화면 표시용 순수 함수 검사: 조회수 줄여 쓰기, 관련 콘텐츠 차례 고르기·다시 묻기 한도

test("view counts use 만 units with one decimal below 100만", () => {
  assert.equal(formatCompactViewCount(1_240_000), "124만");
  assert.equal(formatCompactViewCount(980_000), "98만");
  assert.equal(formatCompactViewCount(612_000), "61.2만");
  assert.equal(formatCompactViewCount(455_000), "45.5만");
  assert.equal(formatCompactViewCount(388_000), "38.8만");
  assert.equal(formatCompactViewCount(10_000), "1만");
  assert.equal(formatCompactViewCount(1_235_000), "124만");
  assert.equal(formatCompactViewCount(999_960), "100만");
  assert.equal(formatCompactViewCount(123_456_789), "12,346만");
});

test("view counts under 10,000 keep the plain number", () => {
  assert.equal(formatCompactViewCount(9_999), "9,999");
  assert.equal(formatCompactViewCount(512), "512");
  assert.equal(formatCompactViewCount(0), "0");
});

const okAnswer = (items) => ({ status: "ok", items });
const sameItem = {
  id: "1",
  title: "익선동 한옥거리",
  relation: "same",
  reason: "같은 곳",
  url: null,
};

test("names without an answer are asked in page order", () => {
  assert.deepEqual(pickNextRelatedContentRequest(["가", "나", "다"], {}, 0), {
    name: "가",
    waitMilliseconds: 0,
  });
  const entries = {
    가: applyRelatedContentAnswer(undefined, okAnswer([sameItem]), 0),
  };
  assert.equal(pickNextRelatedContentRequest(["가", "나", "다"], entries, 0).name, "나");
});

test("a pending answer waits and is asked again after the others", () => {
  const pendingEntry = applyRelatedContentAnswer(
    undefined,
    { status: "pending", items: [] },
    1_000,
  );
  assert.deepEqual(toRelatedContentView(pendingEntry), { phase: "loading" });
  const entries = { 가: pendingEntry };
  // 아직 묻지 않은 이름이 먼저
  assert.equal(pickNextRelatedContentRequest(["가", "나"], entries, 1_000).name, "나");
  const allAsked = {
    ...entries,
    나: applyRelatedContentAnswer(undefined, { status: "notFound", items: [] }, 1_000),
  };
  assert.deepEqual(pickNextRelatedContentRequest(["가", "나"], allAsked, 3_000), {
    name: "가",
    waitMilliseconds: 1_000 + PENDING_RETRY_MILLISECONDS - 3_000,
  });
});

test("pending answers stop after the cap and the cell is hidden", () => {
  let entry;
  for (let count = 0; count < MAXIMUM_PENDING_ANSWER_COUNT; count += 1) {
    entry = applyRelatedContentAnswer(entry, { status: "pending", items: [] }, 0);
    assert.equal(toRelatedContentView(entry).phase, "loading");
  }
  entry = applyRelatedContentAnswer(entry, { status: "pending", items: [] }, 0);
  assert.deepEqual(toRelatedContentView(entry), { phase: "hidden" });
  assert.equal(pickNextRelatedContentRequest(["가"], { 가: entry }, 0), null);
});

test("answers map to ready, empty or hidden and finish the queue", () => {
  assert.deepEqual(
    toRelatedContentView(applyRelatedContentAnswer(undefined, okAnswer([sameItem]), 0)),
    { phase: "ready", items: [sameItem] },
  );
  assert.deepEqual(
    toRelatedContentView(applyRelatedContentAnswer(undefined, okAnswer([]), 0)),
    { phase: "empty" },
  );
  assert.deepEqual(
    toRelatedContentView(
      applyRelatedContentAnswer(undefined, { status: "notFound", items: [] }, 0),
    ),
    { phase: "empty" },
  );
  assert.deepEqual(
    toRelatedContentView(
      applyRelatedContentAnswer(undefined, { status: "unavailable", items: [] }, 0),
    ),
    { phase: "hidden" },
  );
  assert.deepEqual(toRelatedContentView(applyRelatedContentFailure()), {
    phase: "hidden",
  });
  assert.deepEqual(toRelatedContentView(undefined), { phase: "loading" });
  const done = { 가: applyRelatedContentFailure() };
  assert.equal(pickNextRelatedContentRequest(["가"], done, 0), null);
});
}

// operatorTrend
{
// 한눈에 보기 계산 검사: 주 시작일, 주간 추이, 인기 장소, 핵심 숫자, 먼저 할 일, 뜨는 지역, 이용자 막대

const video = (publishedOn, language) => ({ title: publishedOn, channelTitle: "c", publishedOn, language });
const item = (placeKey, viewCount, videoCountByLanguage = {}, videos = []) => ({
  placeKey, viewCount, videoCountByLanguage, videos, isRegistered: false,
});
const todos = {
  newContent: [item("a", 100, { en: 2, ja: 1 }, [video("2026-12-10", "en")]), item("b", 300, { en: 1 })],
  verify: [item("a", 100, { en: 2, ja: 1 })],
  translate: [item("c", 200, { zh: 4 }, [video("2026-12-02", "zh"), video("2026-01-01", "en")])],
  outdated: [],
};

test("week starts on Monday", () => {
  assert.equal(toWeekStart("2026-12-12"), "2026-12-07"); // 토요일
  assert.equal(toWeekStart("2026-12-07"), "2026-12-07"); // 월요일
  assert.equal(toWeekStart("2026-12-13"), "2026-12-07"); // 일요일
});

test("a place on several lists is counted once", () => {
  assert.deepEqual(collectUniqueItems(todos).map((entry) => entry.placeKey), ["a", "b", "c"]);
});

test("weekly series covers 13 weeks ending at the last week and drops older videos", () => {
  const series = toWeeklyVideoSeries([video("2026-12-10", "en"), video("2026-12-02", "zh"), video("2026-01-01", "en"), video("2026-12-03", "ru")], "2026-12-12");
  assert.equal(series.weekStarts.length, TREND_WEEK_COUNT);
  assert.equal(series.weekStarts.at(-1), "2026-12-07");
  assert.equal(series.countsByLanguage.en.at(-1), 1);
  assert.equal(series.countsByLanguage.zh.at(-2), 1);
  assert.equal(series.countsByLanguage.other.at(-2), 1);
  assert.equal(series.countsByLanguage.en.reduce((sum, count) => sum + count, 0), 1); // 1월 영상은 범위 밖
});

test("weekly series counts Korean on its own line instead of other", () => {
  const series = toWeeklyVideoSeries([video("2026-12-10", "ko"), video("2026-12-10", "ru")], "2026-12-12");
  assert.equal(series.countsByLanguage.ko.at(-1), 1);
  assert.equal(series.countsByLanguage.other.at(-1), 1);
});

test("briefing sections keep known topics only and tolerate old responses without sections", () => {
  const sections = [{ topic: "TRENDING_AREA", sentences: ["a"] }, { topic: "UNKNOWN", sentences: ["b"] }, { topic: "POPULAR_PLACE", sentences: [] }];
  assert.deepEqual(toDisplayableSections(sections).map((section) => [section.topic, section.display.targetView]), [["TRENDING_AREA", "areas"]]);
  assert.deepEqual(toDisplayableSections(undefined), []);
  assert.equal(toDisplayableSections([{ topic: "VISIT_SEOUL_GAP", sentences: ["c"] }])[0].display.targetView, "todo");
  assert.equal(toDisplayableSections([{ topic: "VIDEO_LANGUAGE", sentences: ["c"] }])[0].display.targetView, "analysis");
});

test("top places are sorted by views and skip places whose views are unknown", () => {
  assert.deepEqual(toTopPlacesByViews(todos, 2).map((entry) => entry.placeKey), ["b", "c"]);
  // 조회수 합이 0 이어도 영상 조회수를 하나도 못 받았으면 모르는 것이라 뺌, 실제 0 은 남김
  const unknownViews = { ...item("u", 0, { en: 1 }, [{ ...video("2026-12-01", "en"), viewCount: null }]), videoCount: 1 };
  const zeroViews = { ...item("z", 0, { en: 1 }, [{ ...video("2026-12-01", "en"), viewCount: 0 }]), videoCount: 1 };
  const placeKeys = toTopPlacesByViews({ newContent: [unknownViews, zeroViews], verify: [], translate: [], outdated: [] }, 5).map((entry) => entry.placeKey);
  assert.deepEqual(placeKeys, ["z"]);
});

const area = (name, previousVideoCount, recentVideoCount, isRising, extra = {}) => ({
  name, previousVideoCount, recentVideoCount, isRising, videoCount: previousVideoCount + recentVideoCount,
  multiple: recentVideoCount / Math.max(previousVideoCount, 1), ...extra,
});
const areas = { isAvailable: true, areas: [area("a", 4, 8, true), area("b", 2, 10, true), area("c", 5, 6, false), area("d", 0, 9, false), area("e", 0, 2, false)] };

test("key numbers sum four lists and count trending areas with the same rule as the list", () => {
  const keyNumbers = toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, areas);
  // 급상승 a, b + 새로 등장 d (표본 3 미만인 e 는 목록처럼 뺌)
  assert.deepEqual(keyNumbers, { videoCount: 9, todoCount: 4, trendingAreaCount: 3, risingAreaCount: 2, newlyAppearedAreaCount: 1, missingFromVisitSeoulCount: 2 });
  // 목록은 5곳까지만 보여도 숫자는 전체 수
  const manyAreas = { isAvailable: true, areas: Array.from({ length: 8 }, (_, index) => area(`n${index}`, 0, 5 + index, false)) };
  assert.equal(toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, manyAreas).trendingAreaCount, 8);
  assert.equal(toTrendingAreas(manyAreas).length, 5);
  assert.equal(toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, { isAvailable: false, areas: [] }).trendingAreaCount, null);
  assert.equal(countTodos(todos), 4);
  assert.equal(toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, null).trendingAreaCount, null);
});

test("trending areas list rising first, then newly appeared (previous 0), never counting them as rising", () => {
  // 급상승(배수 순) b, a > 새로 등장 d (표본 3 미만인 e 는 뺌), 이전 4주 0 은 급상승으로 세지 않음
  assert.deepEqual(toTrendingAreas(areas).map((entry) => entry.name), ["b", "a", "d"]);
  assert.deepEqual(toTrendingAreas(areas, 2).map((entry) => entry.name), ["b", "a"]);
  assert.deepEqual(toTrendingAreas({ isAvailable: false, areas: [] }), []);
  assert.deepEqual(toTrendingAreas(null), []);
});

test("priority todos use the todo screen sort, one row per place, kind order on ties", () => {
  const entry = (placeKey, videoCount, viewCount = 0) => ({ placeKey, videoCount, viewCount, videos: [], videoCountByLanguage: {} });
  const priorities = toPriorityTodos({
    isVisitSeoulCheckAvailable: true,
    newContent: [entry("few", 1, 900), entry("many", 8), entry("same-new", 3)],
    translate: [entry("same-translate", 3), entry("many", 8)],
    verify: [entry("verify-top", 5)],
    outdated: [entry("old", 2)],
  }, 4);
  assert.deepEqual(priorities.map(({ kind, item: priority }) => [priority.placeKey, kind]), [
    ["many", "newContent"], ["verify-top", "verify"], ["same-new", "newContent"], ["same-translate", "translate"],
  ]);
  // 비짓서울 비교를 못 쓰면 확인 필요만
  const verifyOnly = toPriorityTodos({ isVisitSeoulCheckAvailable: false, newContent: [entry("a", 9)], translate: [], verify: [entry("v", 1)], outdated: [] });
  assert.deepEqual(verifyOnly.map(({ item: priority }) => priority.placeKey), ["v"]);
});

test("keyword names fall back to the original and ignore case", () => {
  assert.equal(toKoreanKeywordName("Street Food", "theme"), "길거리 음식");
  assert.equal(toKoreanKeywordName("bindaetteok", "food"), "빈대떡");
  assert.equal(toKoreanKeywordName("mystery dish", "food"), "mystery dish");
  assert.equal(toKoreanKeywordName("toString", "theme"), "toString");
});

test("large numbers in text get commas but years, dates and decimals stay", () => {
  assert.equal(addThousandsSeparatorsToText("조회수 701442회로 1위"), "조회수 701,442회로 1위");
  assert.equal(addThousandsSeparatorsToText("2026년 12월 12일, 2026-12-12 07:47, 2026.12.12"), "2026년 12월 12일, 2026-12-12 07:47, 2026.12.12");
  assert.equal(addThousandsSeparatorsToText("이미 12,345회, 1234.5배, 영상 18편"), "이미 12,345회, 1234.5배, 영상 18편");
});

test("usage groups sort by count or keep given order and compute ratio", () => {
  const statistics = { totalCount: 10, minimumGroupSize: 5, groups: [
    { dimension: "gender", value: "male", count: 3 }, { dimension: "gender", value: "female", count: 7 },
    { dimension: "ageGroup", value: "thirties", count: 5 }, { dimension: "ageGroup", value: "teens", count: 5 },
  ] };
  const gender = toUsageGroups(statistics, "gender", (value) => value.toUpperCase());
  assert.deepEqual(gender.map((entry) => [entry.label, entry.ratio]), [["FEMALE", 0.7], ["MALE", 0.3]]);
  assert.deepEqual(toUsageGroups(statistics, "ageGroup", (value) => value, ["teens", "twenties", "thirties"]).map((entry) => entry.value), ["teens", "thirties"]);
});
}

// dashboardChartData
{
// 대시보드 그래프 데이터 변환 검사: 장소·주제·하트·호출·평가 값 > 그래프 배열

test("top place bars keep the server order and cut at the limit", () => {
  const places = [1, 2, 3].map((rank) => ({
    displayName: `장소${rank}`,
    interestScore: 10 - rank,
    isInVisitSeoul: rank === 2,
    rank,
  }));
  assert.deepEqual(toTopPlaceBars(places, 2), [
    { displayName: "장소1", interestScore: 9, isInVisitSeoul: false },
    { displayName: "장소2", interestScore: 8, isInVisitSeoul: true },
  ]);
});

test("keyword bars read themes and foods, drop zero counts and sort", () => {
  assert.deepEqual(
    toKeywordBars([
      { theme: "야경", videoCount: 2 },
      { theme: "쇼핑", videoCount: 0 },
      { theme: "카페", videoCount: 5 },
    ]),
    [
      { label: "카페", count: 5 },
      { label: "야경", count: 2 },
    ],
  );
  assert.deepEqual(toKeywordBars([{ name: "떡볶이", videoCount: 3 }]), [{ label: "떡볶이", count: 3 }]);
  assert.deepEqual(toKeywordBars(undefined), []);
});

test("daily series is sorted by date and limited to the latest days", () => {
  const series = toRecentDailySeries(
    [
      { date: "2026-12-03", count: 3 },
      { date: "2026-12-01", count: 1 },
      { date: "2026-12-02", count: 2 },
    ],
    2,
  );
  assert.deepEqual(series, { dates: ["2026-12-02", "2026-12-03"], counts: [2, 3] });
});

test("token split is empty without tokens", () => {
  assert.deepEqual(toTokenSplit({ inputTokens: 0, outputTokens: 0 }), []);
  assert.deepEqual(toTokenSplit({ inputTokens: 10, outputTokens: 4 }), [
    { label: "입력 토큰", count: 10 },
    { label: "출력 토큰", count: 4 },
  ]);
});

const callsByTarget = [
  { target: "SEOUL_API", callCount: 4, averageDurationMilliseconds: 500, failureCount: 1, inputTokens: null, outputTokens: null },
  { target: "LLM", callCount: 10, averageDurationMilliseconds: 2500, failureCount: 2, inputTokens: 100, outputTokens: 40 },
];

test("call target stats sort by call count and convert units", () => {
  const stats = toCallTargetStats(callsByTarget);
  assert.deepEqual(stats.map((stat) => stat.target), ["LLM", "SEOUL_API"]);
  assert.equal(stats[0].successCount, 8);
  assert.equal(stats[0].averageSeconds, 2.5);
  assert.equal(stats[0].totalTokens, 140);
  assert.equal(stats[1].totalTokens, null);
});

test("overall success rate sums every target and is null without calls", () => {
  assert.equal(toOverallSuccessRate(callsByTarget), 11 / 14);
  assert.equal(toOverallSuccessRate([]), null);
});

test("recent call points run oldest first", () => {
  const points = toRecentCallPoints([
    { createdAt: "2026-12-10T10:00:02Z", target: "LLM", durationMilliseconds: 2000, isSuccess: true },
    { createdAt: "2026-12-10T10:00:01Z", target: "LLM", durationMilliseconds: 1000, isSuccess: false },
  ]);
  assert.deepEqual(points.map((point) => point.durationSeconds), [1, 2]);
  assert.equal(points[0].isSuccess, false);
});

test("accuracy and retrieval bars skip null rates and scale to percent", () => {
  assert.deepEqual(
    toAccuracyBars({
      extractionPrecision: 0.5,
      extractionRecall: null,
      matchingPrecision: 1,
      matchingRecall: 0.25,
      matchDecisionAccuracy: null,
    }),
    [
      { label: "추출 정밀도", percent: 50 },
      { label: "공식 정보 대조 정확도", percent: 100 },
      { label: "공식 정보 대조 재현율", percent: 25 },
    ],
  );
  assert.deepEqual(
    toRetrievalBars({ hybridMatchRate: 0.8, keywordOnlyMatchRate: null }),
    [{ label: "의미 + 키워드 검색", percent: 80 }],
  );
});

test("a weekly report is empty only without videos, places and marked places", () => {
  const empty = { videoCounts: { total: 0 }, topPlaces: [], mismatchMarkedPlaces: [] };
  assert.equal(isWeeklyReportEmpty(empty), true);
  assert.equal(isWeeklyReportEmpty({ ...empty, videoCounts: { total: 1 } }), false);
  assert.equal(isWeeklyReportEmpty({ ...empty, topPlaces: [{}] }), false);
});
}

test("지역 변동은 이전 4주가 0이면 신규로, 같은 0건이면 보합으로 표시한다", async () => {
  const { toAreaChange } = await import("../src/features/operator/areas/areaGrowth.ts");
  assert.deepEqual(toAreaChange({ recentVideoCount: 5, previousVideoCount: 0, multiple: 5 }), {
    label: "새로 등장", direction: "up",
  });
  assert.deepEqual(toAreaChange({ recentVideoCount: 0, previousVideoCount: 0, multiple: 0 }), {
    label: "보합", direction: "flat",
  });
  assert.deepEqual(toAreaChange({ recentVideoCount: 2, previousVideoCount: 4, multiple: 0.5 }), {
    label: "표본 적음", direction: "down",
  });
  assert.deepEqual(toAreaChange({ recentVideoCount: 101, previousVideoCount: 100, multiple: 1 }), {
    label: "×1.0", direction: "up",
  });
});

test("장소 반응은 불일치 표시와 미집계를 제외하고 실제 0건을 유지한다", async () => {
  const { sumPlaceEngagement } = await import("../src/features/operator/analysis/analysisData.ts");
  const place = { evidenceVideos: [
    { viewCount: 123, likeCount: 0, isMarkedMismatch: false },
    { viewCount: null, likeCount: null, commentCount: null, isMarkedMismatch: false },
    { viewCount: 999, likeCount: 42, commentCount: 5, isMarkedMismatch: true },
  ] };
  assert.equal(sumPlaceEngagement(place, "viewCount"), 123);
  assert.equal(sumPlaceEngagement(place, "likeCount"), 0);
  assert.equal(sumPlaceEngagement(place, "commentCount"), null);
});
