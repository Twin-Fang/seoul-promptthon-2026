// 대기 화면에서 찾은 장소 칩: S2 이름 > 결과 장소로 바뀌어도 같은 이름은 같은 key
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyStepEvent,
  createInitialStepViews,
} from "../src/features/traveler/pipelineStepViews.ts";
import { toFoundPlaceChips } from "../src/features/traveler/toFoundPlaceChips.ts";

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
