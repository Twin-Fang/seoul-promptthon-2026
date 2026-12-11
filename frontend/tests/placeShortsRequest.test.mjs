// 장소별 쇼츠 조회 키·시점 표기
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAppearanceTime, toPlaceShortsKey } from "../src/features/traveler/toPlaceShortsRequest.ts";

test("matched place uses the official key, others use a normalized name key", () => {
  assert.equal(toPlaceShortsKey({ matchStatus: "MATCHED", official: { baseId: "abc" }, displayName: "경복궁", nameOriginal: "x" }), "official:abc");
  assert.equal(
    toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "Gamkkot-dang Cafe!", nameOriginal: "감꽃당" }),
    "name:gamkkotdangcafe",
  );
  assert.equal(toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "!!", nameOriginal: "감꽃당" }), "name:감꽃당");
  assert.equal(toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "", nameOriginal: "" }), null);
});

test("appearance seconds become m:ss", () => {
  assert.equal(formatAppearanceTime(5), "0:05");
  assert.equal(formatAppearanceTime(125), "2:05");
});
