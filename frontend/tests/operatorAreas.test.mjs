// 뜨는 지역 화면의 순수 함수 검사: 원 크기, 배수 글, 순위, 분류 필터, 주별 합, 장소 상태, 선 그래프 좌표
import assert from "node:assert/strict";
import { test } from "node:test";
import { toBubbleRadius } from "../src/features/operator/areas/bubbleRadius.ts";
import {
  collectCategoryNames,
  filterPlacesByCategory,
  findAreaTodoEntries,
  pickDefaultArea,
  toAreasSubtitle,
  toCategoryVideoCount,
  toLinePoints,
  toMapAreas,
  toMultipleArrowText,
  toMultipleText,
  toOverviewOrder,
  toPlaceStatusLabel,
  toRisingRanking,
  toTopCategoryText,
  toWeeklyTotals,
} from "../src/features/operator/areas/areaDisplay.ts";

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

test("multiple text and arrow", () => {
  assert.equal(toMultipleText(2.8), "2.8배");
  assert.equal(toMultipleArrowText(3.7), "▲ 3.7배");
  assert.equal(toMultipleArrowText(0.8), "▼ 0.8배");
  assert.equal(toMultipleArrowText(1), "- 1.0배");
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
  assert.equal(toTopCategoryText(areas[0]), "음식점 7");
  assert.equal(toTopCategoryText(area("z", 0, 0, false)), null);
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
  assert.equal(toPlaceStatusLabel(todos, "x"), "비짓서울 없음");
  assert.equal(toPlaceStatusLabel(todos, "z"), "확인 필요");
  assert.equal(toPlaceStatusLabel(todos, "w"), "번역 필요");
  assert.equal(toPlaceStatusLabel(todos, "o"), "정보 오래됨");
  assert.equal(toPlaceStatusLabel(todos, "none"), "문제 없음");
});

test("line points span the width, zero sits at the bottom, max at the top", () => {
  const points = toLinePoints([0, 5, 10], 100, 50, 10);
  assert.deepEqual(points, [{ x: 10, y: 40 }, { x: 50, y: 25 }, { x: 90, y: 10 }]);
  assert.deepEqual(toLinePoints([3], 100, 50, 10), [{ x: 50, y: 10 }]);
  assert.equal(toLinePoints([0, 0], 100, 50, 10)[0].y, 40);
});
