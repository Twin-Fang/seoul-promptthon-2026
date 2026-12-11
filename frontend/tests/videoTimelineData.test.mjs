// 분석 결과에 타임라인 합치기: 기존 카드 유지, 새 카드 추가, 보관용 이미지 제거
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mergeTimelineResponse,
  toTimelineTrackData,
  withoutTimelineImages,
} from "../src/core/videoTimelineData.ts";

const card = (placeMentionId, extra) => ({
  placeMentionId,
  displayName: `place ${placeMentionId}`,
  matchStatus: "UNVERIFIED",
  ...extra,
});
const timeline = {
  durationSeconds: 10,
  segments: [{ startSeconds: 0, endSeconds: 10, placeMentionIds: [2], thumbnailBase64: "image" }],
  places: [{ placeMentionId: 2, appearances: [{ startSeconds: 0, endSeconds: 10 }], isFoundInVideo: true }],
};

test("keeps existing cards as they are and appends only new ones", () => {
  const merged = mergeTimelineResponse(
    { status: "NO_PLACE", places: [card(1, { locatedPlace: { name: "kept" } })] },
    { status: "SUCCEEDED", places: [card(1), card(2)], timeline },
  );
  assert.equal(merged.status, "SUCCEEDED");
  assert.deepEqual(merged.places.map((place) => place.placeMentionId), [1, 2]);
  assert.deepEqual(merged.places[0].locatedPlace, { name: "kept" });
});

test("track data links scenes to cards and storage copy drops images", () => {
  const analysis = { places: [card(1), card(2)], timeline };
  const trackData = toTimelineTrackData(analysis);
  assert.deepEqual(trackData.segments[0].placeKeys, ["mention-2"]);
  assert.deepEqual(trackData.places.map((place) => place.displayName), ["place 2"]);
  assert.equal(withoutTimelineImages(analysis).timeline.segments[0].thumbnailBase64, null);
  assert.equal(toTimelineTrackData({ places: [] }), null);
});
