// 동향 계산 검사: 주 시작일, 주간 추이, 언어 비중, 인기 장소, 핵심 숫자, 급상승 순위, 언어 비교, 이용자 막대
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TREND_WEEK_COUNT,
  collectUniqueItems,
  toLanguageShare,
  toTopPlacesByViews,
  toWeekStart,
  toWeeklyVideoSeries,
} from "../src/features/operator/trend/trendData.ts";
import { toLanguageComparison, toRisingAreaRanking, toTrendKeyNumbers } from "../src/features/operator/trend/trendSummary.ts";
import { toUsageGroups } from "../src/features/operator/trend/usageGroups.ts";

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

const area = (name, multiple, isRising) => ({ name, multiple, isRising });
const areas = { isAvailable: true, areas: [area("a", 2.0, true), area("b", 3.7, true), area("c", 1.1, false), area("d", 3.0, true)] };

test("key numbers sum four lists and count rising areas", () => {
  const keyNumbers = toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, areas);
  assert.deepEqual(keyNumbers, { videoCount: 9, todoCount: 4, risingAreaCount: 3, missingFromVisitSeoulCount: 2 });
  assert.equal(toTrendKeyNumbers({ ...todos, totalVideoCount: 9 }, null).risingAreaCount, null);
});

test("rising ranking keeps only rising areas by multiple and limit", () => {
  assert.deepEqual(toRisingAreaRanking(areas, 2).map((entry) => entry.name), ["b", "d"]);
  assert.deepEqual(toRisingAreaRanking({ isAvailable: false, areas: [] }), []);
});

test("language comparison pairs video ratio with translate-needed places", () => {
  const comparison = toLanguageComparison({
    newContent: [],
    verify: [],
    outdated: [],
    translate: [
      { ...item("c", 1, { en: 3, ja: 1 }), missingLanguages: ["ja", "zh"] },
      { ...item("d", 1, { en: 0 }), missingLanguages: ["ja"] },
    ],
  });
  assert.deepEqual(comparison.map((entry) => entry.language), ["en", "ja"]);
  assert.equal(comparison[0].videoRatio, 0.75);
  assert.equal(comparison[0].translateNeededPlaceCount, 0);
  assert.equal(comparison[1].translateNeededPlaceCount, 2);
});

test("usage groups sort by count or keep given order and compute ratio", () => {
  const statistics = { totalCount: 10, minimumGroupSize: 5, groups: [
    { dimension: "gender", value: "male", count: 3 }, { dimension: "gender", value: "female", count: 7 },
    { dimension: "ageGroup", value: "thirties", count: 5 }, { dimension: "ageGroup", value: "teens", count: 5 },
  ] };
  const gender = toUsageGroups(statistics, "gender", (value) => value.toUpperCase());
  assert.deepEqual(gender.map((entry) => [entry.label, entry.ratio]), [["FEMALE", 0.7], ["MALE", 0.3]]);
  assert.deepEqual(toUsageGroups(statistics, "ageGroup", (value) => value, ["teens", "twenties", "thirties"]).map((entry) => entry.value), ["teens", "thirties"]);
});
