// 저장 장소 표시 값 검사: 해석(깨진 값 버림), 병합(빈 값은 기존 유지)
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeSavedPlaceDetail, parseSavedPlaceDetails } from "../src/core/savedPlaceDetails.ts";

test("저장값이 없거나 깨졌으면 빈 값", () => {
  assert.deepEqual(parseSavedPlaceDetails("[]"), {});
  assert.deepEqual(parseSavedPlaceDetails("{broken"), {});
  assert.equal(parseSavedPlaceDetails('{"청계천":{"category":"??"}}')["청계천"].category, "ATTRACTION");
});

test("새 값이 비어 있으면 기존 사진·분류 문구를 유지", () => {
  const previous = { placeId: null, placeName: null, category: "EVENT", label: "축제", labelLanguage: "ko", imageUrl: "https://a", source: "tourApi" };
  const merged = mergeSavedPlaceDetail(previous, { placeId: null, placeName: null, category: "EVENT", label: null, labelLanguage: null, imageUrl: null, source: null });
  assert.deepEqual(merged, previous);
});
