// 영업시간 줄 나누기 검사: 항목 경계 분리, 한 줄 유지, 빈 값
import assert from "node:assert/strict";
import { test } from "node:test";
import { toOpeningHoursLines } from "../src/core/toOpeningHoursLines.ts";

test("glued items split into lines", () => {
  assert.deepEqual(toOpeningHoursLines("[화요일~금요일]- 11:00~23:00- 준비 시간 15:00~17:00"), [
    "[화요일~금요일]",
    "11:00~23:00",
    "준비 시간 15:00~17:00",
  ]);
  assert.deepEqual(toOpeningHoursLines("[평일] 10:00~20:00 [주말] 10:00~18:00"), ["[평일] 10:00~20:00", "[주말] 10:00~18:00"]);
});

test("spaced dash items split, time ranges stay", () => {
  assert.deepEqual(toOpeningHoursLines("[평일] - 11:30~21:30 - 준비시간 15:00~17:00"), [
    "[평일]",
    "11:30~21:30",
    "준비시간 15:00~17:00",
  ]);
  assert.deepEqual(toOpeningHoursLines("[평일] 08:00 - 22:00"), ["[평일] 08:00 - 22:00"]);
});

test("single line stays whole, time ranges are not split", () => {
  assert.deepEqual(toOpeningHoursLines("매일 11:00 - 23:00"), ["매일 11:00 - 23:00"]);
  assert.deepEqual(toOpeningHoursLines("09:00-18:00"), ["09:00-18:00"]);
});

test("existing line breaks are kept", () => {
  assert.deepEqual(toOpeningHoursLines("월~금 09:00~18:00\n토 10:00~14:00"), ["월~금 09:00~18:00", "토 10:00~14:00"]);
});

test("empty values give no lines", () => {
  assert.deepEqual(toOpeningHoursLines(""), []);
  assert.deepEqual(toOpeningHoursLines(null), []);
  assert.deepEqual(toOpeningHoursLines(undefined), []);
  assert.deepEqual(toOpeningHoursLines("  - "), []);
});
