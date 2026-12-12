import assert from "node:assert/strict";
import { test } from "node:test";
import { toValidCapacity } from "../src/features/traveler/toTransitCards.ts";

// 현재 대수 / 전체 대수: 현재가 전체보다 크면 전체를 숨김 (#428)

test("현재가 전체보다 크면 전체 수치를 숨김", () => {
  assert.equal(toValidCapacity(40, 25), undefined);
});

test("현재가 전체 이하면 전체 수치를 그대로 씀", () => {
  assert.equal(toValidCapacity(7, 25), 25);
  assert.equal(toValidCapacity(25, 25), 25);
});

test("현재 값이 없거나 전체가 없으면 판단하지 않음", () => {
  assert.equal(toValidCapacity(undefined, 25), 25);
  assert.equal(toValidCapacity(5, null), undefined);
});
