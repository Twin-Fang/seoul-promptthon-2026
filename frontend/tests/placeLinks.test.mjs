import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSelectedPlaceMentionId, toPlacePagePath, toSharedResultPlacePath } from "../src/core/routes.ts";
import { toLikedPlaceLinkPath } from "../src/core/toLikedPlaceLinkPath.ts";
import { toAccessibilityEntries, toAccessibilityText } from "../src/features/traveler/toAccessibilityText.ts";

// 장소 페이지·결과 장소 링크 주소, 좋아요 카드의 링크 판정, 편의시설 줄

const baseDetail = { placeId: null, placeName: null, category: "ATTRACTION", label: null, labelLanguage: null, imageUrl: null, source: null, shareId: null, placeMentionId: null, placeOriginKind: null };

test("장소 페이지 주소는 ID 를 인코딩", () => {
  assert.equal(toPlacePagePath("tour-130284"), "/place/tour-130284");
  assert.equal(toPlacePagePath("a/b c"), "/place/a%2Fb%20c");
});

test("결과 장소 링크는 번호가 있을 때만 ?place= 를 붙임", () => {
  assert.equal(toSharedResultPlacePath("abc", 3), "/r/abc?place=3");
  assert.equal(toSharedResultPlacePath("abc", null), "/r/abc");
});

test("?place= 값은 숫자만 번호로 읽음", () => {
  assert.equal(parseSelectedPlaceMentionId("31"), 31);
  assert.equal(parseSelectedPlaceMentionId("0"), 0);
  for (const invalid of [null, undefined, "", "x", "-1", "1.5", "12345678901", "3 "]) {
    assert.equal(parseSelectedPlaceMentionId(invalid), null);
  }
});

test("주변 장소 카드는 ID 가 있을 때만 장소 페이지로", () => {
  assert.equal(toLikedPlaceLinkPath({ ...baseDetail, placeOriginKind: "NEARBY", placeId: "tour-1" }, null), "/place/tour-1");
  assert.equal(toLikedPlaceLinkPath({ ...baseDetail, placeOriginKind: "NEARBY", placeId: null, shareId: "s" }, 4), null);
});

test("영상 장소 카드는 저장된 번호, 없으면 결과에서 찾은 번호로 결과 화면", () => {
  const video = { ...baseDetail, placeOriginKind: "VIDEO", shareId: "s1" };
  assert.equal(toLikedPlaceLinkPath({ ...video, placeMentionId: 7 }, 9), "/r/s1?place=7");
  assert.equal(toLikedPlaceLinkPath(video, 9), "/r/s1?place=9");
  // 예전 항목(출처 종류 없음)도 결과를 알면 영상 장소로 봄
  assert.equal(toLikedPlaceLinkPath({ ...baseDetail, shareId: "s1" }, 2), "/r/s1?place=2");
});

test("결과도 번호도 모르면 링크가 아님", () => {
  assert.equal(toLikedPlaceLinkPath(undefined, 1), null);
  assert.equal(toLikedPlaceLinkPath({ ...baseDetail, placeOriginKind: "VIDEO", shareId: null, placeMentionId: 3 }, 3), null);
  assert.equal(toLikedPlaceLinkPath({ ...baseDetail, placeOriginKind: "VIDEO", shareId: "s1" }, null), null);
});

test("편의시설은 값이 있는 항목만 이름·값으로 나눔", () => {
  const labels = { wheelchair: "휠체어", elevator: "엘리베이터" };
  const accessibility = { wheelchair: "대여 가능", elevator: null, parking: "" , route: "경사로" };
  assert.deepEqual(toAccessibilityEntries(accessibility, labels), [
    { label: "휠체어", text: "대여 가능" },
    { label: "route", text: "경사로" },
  ]);
  assert.equal(toAccessibilityText(accessibility, labels), "휠체어: 대여 가능\nroute: 경사로");
  assert.deepEqual(toAccessibilityEntries(null, labels), []);
});
