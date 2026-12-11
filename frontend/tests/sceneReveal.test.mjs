// 장면 장소 하나씩 보여주는 연출: 간격 계산과 시작 조건
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAXIMUM_REVEAL_MILLISECONDS,
  toRevealStepMilliseconds,
  shouldStartReveal,
} from "../src/features/traveler/sceneReveal.ts";

test("toRevealStepMilliseconds", () => {
  assert.equal(toRevealStepMilliseconds(0), 0);
  assert.equal(toRevealStepMilliseconds(1), 600);
  assert.equal(toRevealStepMilliseconds(2), 600);
  assert.equal(toRevealStepMilliseconds(5), 333);
  assert.equal(toRevealStepMilliseconds(10), 181);
  for (let placeCount = 1; placeCount <= 30; placeCount += 1) {
    assert.ok(
      (placeCount + 1) * toRevealStepMilliseconds(placeCount) <=
        MAXIMUM_REVEAL_MILLISECONDS,
    );
  }
});

test("shouldStartReveal", () => {
  const base = {
    wasReadingScenes: true,
    isReadingScenes: false,
    newPlaceCount: 2,
    isMotionReduced: false,
  };
  assert.equal(shouldStartReveal(base), true);
  assert.equal(shouldStartReveal({ ...base, wasReadingScenes: false }), false);
  assert.equal(shouldStartReveal({ ...base, newPlaceCount: 0 }), false);
  assert.equal(shouldStartReveal({ ...base, isMotionReduced: true }), false);
  assert.equal(shouldStartReveal({ ...base, isReadingScenes: true }), false);
});
