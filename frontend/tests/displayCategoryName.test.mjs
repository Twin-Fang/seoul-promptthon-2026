// 분류 표시 방어: 코드는 숨기고 이름은 첫 구간만
import assert from "node:assert/strict";
import { test } from "node:test";
import { toDisplayCategoryName } from "../src/features/traveler/toResultCards.ts";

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
