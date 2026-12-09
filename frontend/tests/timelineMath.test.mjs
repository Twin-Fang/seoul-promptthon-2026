// 타임라인 화면 계산 검사: 위치 비율, 지금 구간 찾기, 시각 표기
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findActiveSegmentIndex,
  formatClockText,
  toPercentOfDuration,
} from "../src/core/timelineMath.ts";

const segments = [
  { startSeconds: 0, endSeconds: 1 },
  { startSeconds: 1, endSeconds: 4.5 },
  { startSeconds: 4.5, endSeconds: 6 },
];

test("position is a percent of the video length, kept inside 0 to 100", () => {
  assert.equal(toPercentOfDuration(3, 12), 25);
  assert.equal(toPercentOfDuration(-1, 12), 0);
  assert.equal(toPercentOfDuration(99, 12), 100);
  assert.equal(toPercentOfDuration(5, 0), 0);
});

test("the active segment is the one that contains the current time", () => {
  assert.equal(findActiveSegmentIndex(segments, 0), 0);
  assert.equal(findActiveSegmentIndex(segments, 1), 1);
  assert.equal(findActiveSegmentIndex(segments, 4.49), 1);
  assert.equal(findActiveSegmentIndex(segments, 5.9), 2);
});

test("past the end keeps the last segment, no segments means none", () => {
  assert.equal(findActiveSegmentIndex(segments, 60), 2);
  assert.equal(findActiveSegmentIndex([], 3), -1);
});

test("clock text is m:ss", () => {
  assert.equal(formatClockText(0), "0:00");
  assert.equal(formatClockText(65.9), "1:05");
});
