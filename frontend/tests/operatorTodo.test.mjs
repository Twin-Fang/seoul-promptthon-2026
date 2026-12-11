// 운영자 할 일 화면의 순수 함수 검사: 화면 고르기, 거르기, 쪽 나누기, 내려받기 글 만들기
import assert from "node:assert/strict";
import { test } from "node:test";
import { readOperatorView } from "../src/features/operator/operatorNavigation.ts";
import {
  buildTodoFilterOptions,
  filterTodoItems,
  isTodoFilterActive,
  paginate,
  sortTodoItems,
} from "../src/features/operator/todo/todoFilter.ts";
import {
  toTodoCsv,
  toTodoMarkdown,
} from "../src/features/operator/todo/todoExport.ts";

const emptyFilter = {
  searchText: "",
  area: null,
  category: null,
  language: null,
  registered: "all",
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
  assert.equal(readOperatorView(""), "todo");
  assert.equal(readOperatorView("?view=areas"), "areas");
  assert.equal(readOperatorView("?view=zzz"), "todo");
});

test("translate list filters by missing language", () => {
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "translate", { ...emptyFilter, language: "es" }),
    ),
    ["b"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "translate", { ...emptyFilter, language: "ru" }),
    ),
    ["a", "b"],
  );
});

test("other lists filter by video language", () => {
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", { ...emptyFilter, language: "en" }),
    ),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "verify", { ...emptyFilter, language: "ru" }),
    ),
    [],
  );
});

test("filters combine search text, category and registration", () => {
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", {
        ...emptyFilter,
        searchText: " gamkko ",
      }),
    ),
    ["a"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", {
        ...emptyFilter,
        searchText: "익선",
      }),
    ),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", {
        ...emptyFilter,
        category: "market",
      }),
    ),
    ["c"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", {
        ...emptyFilter,
        registered: "yes",
      }),
    ),
    ["b"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", {
        ...emptyFilter,
        registered: "no",
      }),
    ),
    ["a", "c"],
  );
});

test("area filter keeps only items from the chosen area", () => {
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", { ...emptyFilter, area: "익선동" }),
    ),
    ["a", "c"],
  );
  assert.deepEqual(
    keysOf(
      filterTodoItems(items, "newContent", { ...emptyFilter, area: "성수" }),
    ),
    [],
  );
  assert.equal(isTodoFilterActive({ ...emptyFilter, area: "익선동" }), true);
  assert.equal(isTodoFilterActive(emptyFilter), false);
});

test("area options come from the items' area hints without blanks", () => {
  const options = buildTodoFilterOptions(
    [...items, { ...item, placeKey: "d", areaHint: "성수" }],
    "newContent",
  );
  assert.deepEqual(options.areas, ["성수", "익선동"]);
});

test("lists sort by views, and the outdated list by oldest edit first", () => {
  assert.deepEqual(keysOf(sortTodoItems(items, "newContent")), ["b", "a", "c"]);
  assert.deepEqual(keysOf(sortTodoItems(items, "outdated")), ["c", "a", "b"]);
  // 원본 순서는 바뀌지 않음
  assert.deepEqual(keysOf(items), ["a", "b", "c"]);
});

test("page number is clamped to the last page", () => {
  assert.equal(paginate(Array.from({ length: 25 }), 9, 20).page, 2);
  assert.equal(paginate(Array.from({ length: 25 }), 9, 20).pageItems.length, 5);
  assert.equal(paginate(Array.from({ length: 25 }), 0, 20).page, 1);
  assert.equal(paginate([], 1, 20).pageCount, 1);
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
