// 저장 키 검사: 식별자 우선, 예전 이름 키 이전, http 사진 https 변환
import assert from "node:assert/strict";
import { test } from "node:test";
import { toSecureImageUrl, parseSavedPlaceDetails } from "../src/core/savedPlaceDetails.ts";
import { migrateLegacySavedPlace, toSavedPlaceKey } from "../src/core/savedPlaceKeys.ts";

const detail = { placeId: null, placeName: null, category: "ATTRACTION", label: null, labelLanguage: null, imageUrl: "https://a", source: null };

test("식별자가 있으면 id 키, 없거나 비면 이름", () => {
  assert.equal(toSavedPlaceKey("123", "청계천"), "id:123");
  assert.equal(toSavedPlaceKey(null, "청계천"), "청계천");
  assert.equal(toSavedPlaceKey("", "청계천"), "청계천");
});

test("예전 이름 키는 식별자 키로 옮기고 표시 값도 따라감", () => {
  const moved = migrateLegacySavedPlace({ savedKeys: ["남산", "청계천"], details: { 청계천: detail } }, "청계천", "id:1");
  assert.deepEqual(moved.savedKeys, ["남산", "id:1"]);
  assert.deepEqual(Object.keys(moved.details), ["id:1"]);
});

test("옮길 것이 없거나 이미 새 키가 있으면 중복 없이 처리", () => {
  assert.equal(migrateLegacySavedPlace({ savedKeys: ["남산"], details: {} }, "청계천", "id:1"), null);
  assert.equal(migrateLegacySavedPlace({ savedKeys: ["남산"], details: {} }, "남산", "남산"), null);
  const merged = migrateLegacySavedPlace({ savedKeys: ["청계천", "id:1"], details: { 청계천: detail } }, "청계천", "id:1");
  assert.deepEqual(merged.savedKeys, ["id:1"]);
});

test("http 사진은 https 로, 그 외 형식은 버림", () => {
  assert.equal(toSecureImageUrl("http://a/b.jpg"), "https://a/b.jpg");
  assert.equal(toSecureImageUrl("data:x"), null);
  const parsed = parseSavedPlaceDetails('{"청계천":{"imageUrl":"http://a/b.jpg"}}');
  assert.equal(parsed["청계천"].imageUrl, "https://a/b.jpg");
});
