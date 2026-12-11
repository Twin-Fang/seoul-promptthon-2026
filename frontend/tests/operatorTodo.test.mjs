// 운영자 할 일 화면의 순수 함수 검사: 화면 고르기, 거르기, 쪽 나누기, 내려받기 글 만들기
import assert from "node:assert/strict";
import { test } from "node:test";
import { readOperatorView } from "../src/features/operator/operatorNavigation.ts";
import {
  buildTodoFilterOptions,
  filterTodoItems,
  isTodoFilterActive,
  paginate,
  pickVisibleFilterOptions,
  sortTodoItems,
} from "../src/features/operator/todo/todoFilter.ts";
import {
  buildTodoSummaryCards,
  countDaysBetween,
  countMonthsBetween,
  findLatestPublishedOn,
  toLanguageChipCode,
  toLanguageVideoCounts,
} from "../src/features/operator/todo/todoMetrics.ts";
import { toTodoStatus } from "../src/features/operator/todo/todoStatus.ts";
import {
  toTodoCsv,
  toTodoMarkdown,
} from "../src/features/operator/todo/todoExport.ts";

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

test("filter options come from the items, most frequent first, without blanks", () => {
  const options = buildTodoFilterOptions([
    ...items,
    { ...item, placeKey: "d", areaHint: "성수" },
    { ...item, placeKey: "e", areaHint: "성수" },
  ]);
  assert.deepEqual(options.areas, ["성수", "익선동"]);
  assert.deepEqual(options.languages[0], { languageCode: "en", itemCount: 4 });
  assert.equal(options.categories[0], "cafe");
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

test("collapsed chip rows keep the selected option visible", () => {
  const options = ["a", "b", "c", "d", "e", "f"].map((value) => ({ value }));
  const values = (list) => list.map((option) => option.value);
  assert.deepEqual(values(pickVisibleFilterOptions(options, "all", 4, false)), ["a", "b", "c", "d"]);
  assert.deepEqual(values(pickVisibleFilterOptions(options, "f", 4, false)), ["a", "b", "c", "d", "f"]);
  assert.equal(pickVisibleFilterOptions(options, "all", 4, true).length, 6);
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

test("summary cards count this week, 5+ videos, Japanese gaps and year-old edits", () => {
  const countOf = (todos) =>
    Object.fromEntries(buildTodoSummaryCards(todos).map((card) => [card.summaryKey, card.count]));
  assert.deepEqual(countOf(baseTodos), {
    newThisWeek: 2,
    manyVideosNotRegistered: 1,
    japaneseEditionMissing: 1,
    outdatedOverYear: 1,
  });
});

test("summary cards that need the visit seoul comparison are dropped without it", () => {
  const cards = buildTodoSummaryCards({ ...baseTodos, isVisitSeoulCheckAvailable: false });
  assert.deepEqual(cards.map((card) => card.summaryKey), ["newThisWeek"]);
});

test("derived values: language chips, day and month gaps, latest video", () => {
  assert.equal(toLanguageChipCode("zh-CN"), "ZH");
  assert.equal(toLanguageChipCode("en"), "EN");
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
