// 뜨는 지역 화면의 순수 함수 검사: 지도 원 크기, 배수 글, 지역 할 일 찾기
import assert from "node:assert/strict";
import { test } from "node:test";
import { toBubbleRadius } from "../src/features/operator/areas/bubbleRadius.ts";

test("bubble radius grows with area, within limits", () => {
  assert.equal(toBubbleRadius(40, 40), 28);
  assert.equal(toBubbleRadius(0, 40), 8);
  assert.equal(toBubbleRadius(10, 40), 18); // 8 + (28 - 8) * sqrt(10 / 40)
  assert.equal(toBubbleRadius(0, 0), 8);
});

import {
  findAreaTodoEntries,
  toMapAreas,
  toMultipleText,
  toRisingCriterionSentence,
  toSummaryAreas,
} from "../src/features/operator/areas/areaDisplay.ts";

const area = (name, videoCount, multiple, isRising) => ({
  name, latitude: 37.5, longitude: 127, visitRate: 5, videoCount,
  shortsRate: 10, multiple, isRising, aiEstimatedPlaceCount: 0, placeKeys: [],
});

test("criterion sentence uses the server thresholds", () => {
  assert.equal(
    toRisingCriterionSentence(3, 2),
    "영상이 3개 이상이고, 쇼츠 비율이 실태조사 방문율의 2배 이상이면 떠오르는 곳으로 봅니다.",
  );
});

test("multiple is shown with one decimal", () => {
  assert.equal(toMultipleText(2.8), "2.8배");
  assert.equal(toMultipleText(2), "2.0배");
});

test("map drops areas without videos", () => {
  assert.deepEqual(toMapAreas([area("a", 0, 0, false), area("b", 3, 1, false)]).map((a) => a.name), ["b"]);
});

test("summary lists rising areas first, by multiple, at most four", () => {
  const names = toSummaryAreas([
    area("flat", 40, 1.0, false), area("a", 5, 2.1, true), area("b", 6, 2.8, true),
    area("c", 7, 2.5, true), area("d", 8, 2.2, true), area("e", 9, 2.0, true),
  ]).map((a) => a.name);
  assert.deepEqual(names, ["b", "c", "d", "a"]);
});

test("area todos are found by place key in list order", () => {
  const item = (placeKey) => ({ placeKey });
  const todos = { newContent: [item("x"), item("y")], verify: [item("z")], translate: [item("x")], outdated: [] };
  const entries = findAreaTodoEntries(todos, ["x", "z"]);
  assert.deepEqual(entries.map((e) => `${e.kind}:${e.item.placeKey}`), ["newContent:x", "verify:z", "translate:x"]);
});
