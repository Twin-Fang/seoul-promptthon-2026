// 동향 그래프 데이터 계산 검사: 주 시작일, 주간 추이, 언어 비중, 인기 장소, 일별 새 소식
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TREND_WEEK_COUNT,
  collectUniqueItems,
  toDailyUpdateCounts,
  toLanguageShare,
  toTopPlacesByViews,
  toWeekStart,
  toWeeklyVideoSeries,
} from "../src/features/operator/trend/trendData.ts";

const video = (publishedOn, language) => ({ title: publishedOn, channelTitle: "c", publishedOn, language });
const item = (placeKey, viewCount, videoCountByLanguage = {}, videos = []) => ({
  placeKey, viewCount, videoCountByLanguage, videos, isRegistered: false,
});
const todos = {
  newContent: [item("a", 100, { en: 2, ja: 1 }, [video("2026-12-10", "en")]), item("b", 300, { en: 1 })],
  verify: [item("a", 100, { en: 2, ja: 1 })],
  translate: [item("c", 200, { zh: 4 }, [video("2026-12-02", "zh"), video("2026-01-01", "en")])],
  outdated: [],
};

test("week starts on Monday", () => {
  assert.equal(toWeekStart("2026-12-12"), "2026-12-07"); // 토요일
  assert.equal(toWeekStart("2026-12-07"), "2026-12-07"); // 월요일
  assert.equal(toWeekStart("2026-12-13"), "2026-12-07"); // 일요일
});

test("a place on several lists is counted once", () => {
  assert.deepEqual(collectUniqueItems(todos).map((entry) => entry.placeKey), ["a", "b", "c"]);
});

test("weekly series covers 13 weeks ending at the last week and drops older videos", () => {
  const series = toWeeklyVideoSeries([video("2026-12-10", "en"), video("2026-12-02", "zh"), video("2026-01-01", "en"), video("2026-12-03", "ru")], "2026-12-12");
  assert.equal(series.weekStarts.length, TREND_WEEK_COUNT);
  assert.equal(series.weekStarts.at(-1), "2026-12-07");
  assert.equal(series.countsByLanguage.en.at(-1), 1);
  assert.equal(series.countsByLanguage.zh.at(-2), 1);
  assert.equal(series.countsByLanguage.other.at(-2), 1);
  assert.equal(series.countsByLanguage.en.reduce((sum, count) => sum + count, 0), 1); // 1월 영상은 범위 밖
});

test("language share sums unique places and sorts by count", () => {
  assert.deepEqual(toLanguageShare(todos), [
    { language: "zh", videoCount: 4 }, { language: "en", videoCount: 3 }, { language: "ja", videoCount: 1 },
  ]);
});

test("top places are sorted by views", () => {
  assert.deepEqual(toTopPlacesByViews(todos, 2).map((entry) => entry.placeKey), ["b", "c"]);
});

test("updates are counted per day and type", () => {
  const counts = toDailyUpdateCounts({ updates: [
    { type: "PUBLISH", occurredAt: "2026-12-12T00:12:00+09:00" },
    { type: "UPDATE", occurredAt: "2026-12-11T21:40:00+09:00" },
    { type: "UPDATE", occurredAt: "2026-12-11T18:05:00+09:00" },
    { type: "UNPUBLISH", occurredAt: "2026-12-11T10:22:00+09:00" },
  ] });
  assert.deepEqual(counts.dates, ["2026-12-11", "2026-12-12"]);
  assert.deepEqual(counts.publishCounts, [0, 1]);
  assert.deepEqual(counts.updateCounts, [2, 0]);
  assert.deepEqual(counts.unpublishCounts, [1, 0]);
});
