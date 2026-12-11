import assert from "node:assert/strict";
import { test } from "node:test";
import { applySavedPlaceOrigins, hasSavedPlaceWithoutShareId } from "../src/core/applySavedPlaceOrigins.ts";
import { findAnalyzedPlace, toLikedPlacePhotoUrls, toLikedPlaceSource } from "../src/core/likedPlaceSource.ts";
import { mergeSavedPlaceDetail, parseSavedPlaceDetails } from "../src/core/savedPlaceDetails.ts";
import { toYouTubeThumbnailUrl, toYouTubeWatchUrlAt } from "../src/core/youtubeVideoId.ts";

// 좋아요 화면: 저장 값 확장, 예전 항목 채우기, 카드 사진 순서, 분석 결과에서 상세 값 뽑기

const emptyDetail = { placeId: null, placeName: null, category: "ATTRACTION", label: null, labelLanguage: null, imageUrl: null, source: null, shareId: null, placeMentionId: null, placeOriginKind: null };

const analysis = {
  video: { platform: "YOUTUBE", externalVideoId: "aqz-KE-bpKQ", title: "Cafes", channelTitle: "vibes" },
  places: [
    { placeMentionId: 31, nameOriginal: "감꽃당", displayName: "Gamkkotdang", official: { summary: "소개", address: "주소", subwayInfo: "역", operatingHours: "10-22", extras: { imageUrl: "http://photo/a.jpg", closedDays: "월", priceText: null, homepage: null } } },
    { placeMentionId: 32, nameOriginal: "경복궁", displayName: "Gyeongbokgung", official: null },
  ],
  timeline: {
    segments: [
      { startSeconds: 20, placeMentionIds: [32], imageUrl: "/api/scene-images/late.jpg" },
      { startSeconds: 9, placeMentionIds: [32], imageUrl: null },
      { startSeconds: 12, placeMentionIds: [32], imageUrl: "/api/scene-images/first.jpg" },
    ],
    places: [{ placeMentionId: 32, appearances: [{ startSeconds: 20 }, { startSeconds: 9 }] }],
  },
};

test("예전 저장 값은 새 필드가 없어도 읽고 병합에서 기존 값을 유지", () => {
  const parsed = parseSavedPlaceDetails('{"청계천":{"category":"EVENT"},"a":{"shareId":"s1","placeMentionId":3,"placeOriginKind":"VIDEO"},"b":{"placeMentionId":"x","placeOriginKind":"??"}}');
  assert.deepEqual([parsed["청계천"].shareId, parsed["청계천"].placeMentionId, parsed["청계천"].placeOriginKind], [null, null, null]);
  assert.deepEqual([parsed.a.shareId, parsed.a.placeMentionId, parsed.a.placeOriginKind], ["s1", 3, "VIDEO"]);
  assert.deepEqual([parsed.b.placeMentionId, parsed.b.placeOriginKind], [null, null]);
  assert.equal(mergeSavedPlaceDetail(parsed.a, { ...emptyDetail }).shareId, "s1");
});

test("shareId 가 빈 이름 키 항목만 채우고 주변 장소는 건드리지 않음", () => {
  const details = { 광장시장: { ...emptyDetail }, 경복궁: { ...emptyDetail, shareId: "kept" }, "id:n1": { ...emptyDetail, placeOriginKind: "NEARBY" } };
  const savedKeys = ["광장시장", "경복궁", "id:n1", "표시값없음"];
  assert.equal(hasSavedPlaceWithoutShareId(savedKeys, details), true);
  assert.equal(hasSavedPlaceWithoutShareId(["경복궁", "id:n1"], details), false);
  const origins = [
    { placeName: "광장시장", shareId: "s1" },
    { placeName: "경복궁", shareId: "other" },
    { placeName: "표시값없음", shareId: "s2" },
  ];
  const filled = applySavedPlaceOrigins(savedKeys, details, origins);
  assert.equal(filled["광장시장"].shareId, "s1");
  assert.equal(filled["경복궁"].shareId, "kept");
  assert.equal(filled["표시값없음"].shareId, "s2");
  assert.equal(filled["표시값없음"].category, "ATTRACTION");
  assert.equal(filled["id:n1"].shareId, null);
  assert.equal(applySavedPlaceOrigins(savedKeys, filled, origins), null);
});

test("결과에서 장소를 번호로 먼저, 없으면 이름으로 찾음", () => {
  assert.equal(findAnalyzedPlace(analysis, { ...emptyDetail, placeMentionId: 32 }, "아무거나").placeMentionId, 32);
  assert.equal(findAnalyzedPlace(analysis, undefined, "gamkkot-dang").placeMentionId, 31);
  assert.equal(findAnalyzedPlace(analysis, undefined, "없는 곳"), null);
});

test("영상 장소: 공식 사진, 첫 장면 캡처, 나온 시각, 영상 정보를 뽑음", () => {
  const official = toLikedPlaceSource(analysis, undefined, "감꽃당");
  assert.equal(official.officialImageUrl, "https://photo/a.jpg");
  assert.equal(official.sceneImageUrl, null);
  assert.equal(official.closedDays, "월");
  const scene = toLikedPlaceSource(analysis, undefined, "경복궁");
  assert.equal(scene.officialImageUrl, null);
  assert.equal(scene.sceneImageUrl, "/api/scene-images/first.jpg");
  assert.equal(scene.video.appearanceSeconds, 9);
  assert.equal(scene.video.watchUrl, "https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=9s");
  assert.equal(scene.videoThumbnailUrl, toYouTubeThumbnailUrl("aqz-KE-bpKQ"));
  assert.equal(toLikedPlaceSource(analysis, undefined, "없는 곳"), null);
  assert.equal(toYouTubeWatchUrlAt("abc", -3.7), "https://www.youtube.com/watch?v=abc&t=0s");
});

test("카드 사진 순서: 공식 > 장면 > 썸네일, 중복·빈 값 제외, 주변 장소는 영상 사진 없음", () => {
  const source = toLikedPlaceSource(analysis, undefined, "경복궁");
  assert.deepEqual(toLikedPlacePhotoUrls({ ...emptyDetail, imageUrl: "https://saved/a.jpg" }, source, null), [
    "https://saved/a.jpg",
    "/api/scene-images/first.jpg",
    toYouTubeThumbnailUrl("aqz-KE-bpKQ"),
  ]);
  assert.deepEqual(toLikedPlacePhotoUrls(undefined, null, null), []);
  const nearby = { ...emptyDetail, placeOriginKind: "NEARBY", imageUrl: "https://saved/a.jpg" };
  assert.deepEqual(toLikedPlacePhotoUrls(nearby, source, "https://detail/b.jpg"), ["https://saved/a.jpg", "https://detail/b.jpg"]);
  assert.deepEqual(toLikedPlacePhotoUrls({ ...nearby, imageUrl: null }, source, null), []);
});
