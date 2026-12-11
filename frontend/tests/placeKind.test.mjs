// 장소 세분류 판정 검사: 지도 업종 > 이름 > 분류 코드 순서
import assert from "node:assert/strict";
import { test } from "node:test";
import { toPlaceKind } from "../src/core/placeKind.ts";

test("map business type wins over the data category", () => {
  assert.equal(toPlaceKind({ category: "restaurant", businessType: "음식점 > 카페" }), "cafe");
  assert.equal(toPlaceKind({ category: null, businessType: "음식점 > 술집 > 호프" }), "bar");
  assert.equal(toPlaceKind({ category: null, businessType: "여행 > 관광,명소 > 문화유적 > 고궁,궁" }), "heritage");
});

test("a clear name refines a broad category", () => {
  assert.equal(toPlaceKind({ category: "shopping", name: "광장시장" }), "market");
  assert.equal(toPlaceKind({ category: "attraction", name: "서울숲" }), "nature");
  assert.equal(toPlaceKind({ category: "attraction", name: "N서울타워" }), "view");
});

test("a restaurant name does not turn into another kind", () => {
  assert.equal(toPlaceKind({ category: "restaurant", name: "시장 칼국수" }), "restaurant");
  assert.equal(toPlaceKind({ category: "restaurant", name: "별다방 커피" }), "cafe");
});

test("unknown codes fall back to a generic place", () => {
  assert.equal(toPlaceKind({ category: "zzz" }), "place");
  assert.equal(toPlaceKind({ category: null }), "place");
});
