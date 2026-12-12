import assert from "node:assert/strict";
import { test } from "node:test";
import { findNextReadyCardIndex, isSeoulCardReady } from "../src/features/traveler/seoulCardRotation.ts";

const cards = [{ imageUrl: "a" }, { imageUrl: "b" }, { imageUrl: "c" }, { imageUrl: null }];

test("사진을 받는 중인 카드는 건너뛰고 준비된 다음 카드로 넘어간다", () => {
  assert.equal(findNextReadyCardIndex(cards, 0, new Set(["a", "c"])), 2);
  assert.equal(findNextReadyCardIndex(cards, 3, new Set(["a"])), 0);
});

test("준비된 다른 카드가 없거나 한 장뿐이면 그대로 둔다", () => {
  assert.equal(findNextReadyCardIndex(cards.slice(0, 2), 0, new Set(["a"])), 0);
  assert.equal(findNextReadyCardIndex(cards.slice(0, 1), 0, new Set(["a"])), 0);
});

test("사진이 없는 카드는 바로 보여 줄 수 있다", () => {
  assert.equal(isSeoulCardReady(cards[3], new Set()), true);
  assert.equal(isSeoulCardReady(cards[0], new Set()), false);
});
