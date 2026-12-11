// 대시보드 그래프 데이터 변환 검사: 장소·주제·하트·호출·평가 값 > 그래프 배열
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isWeeklyReportEmpty,
  toAccuracyBars,
  toCallTargetStats,
  toKeywordBars,
  toOverallSuccessRate,
  toRecentCallPoints,
  toRecentDailySeries,
  toRetrievalBars,
  toTokenSplit,
  toTopPlaceBars,
} from "../src/features/dashboard/dashboardChartData.ts";

test("top place bars keep the server order and cut at the limit", () => {
  const places = [1, 2, 3].map((rank) => ({
    displayName: `장소${rank}`,
    interestScore: 10 - rank,
    isInVisitSeoul: rank === 2,
    rank,
  }));
  assert.deepEqual(toTopPlaceBars(places, 2), [
    { displayName: "장소1", interestScore: 9, isInVisitSeoul: false },
    { displayName: "장소2", interestScore: 8, isInVisitSeoul: true },
  ]);
});

test("keyword bars read themes and foods, drop zero counts and sort", () => {
  assert.deepEqual(
    toKeywordBars([
      { theme: "야경", videoCount: 2 },
      { theme: "쇼핑", videoCount: 0 },
      { theme: "카페", videoCount: 5 },
    ]),
    [
      { label: "카페", count: 5 },
      { label: "야경", count: 2 },
    ],
  );
  assert.deepEqual(toKeywordBars([{ name: "떡볶이", videoCount: 3 }]), [{ label: "떡볶이", count: 3 }]);
  assert.deepEqual(toKeywordBars(undefined), []);
});

test("daily series is sorted by date and limited to the latest days", () => {
  const series = toRecentDailySeries(
    [
      { date: "2026-12-03", count: 3 },
      { date: "2026-12-01", count: 1 },
      { date: "2026-12-02", count: 2 },
    ],
    2,
  );
  assert.deepEqual(series, { dates: ["2026-12-02", "2026-12-03"], counts: [2, 3] });
});

test("token split is empty without tokens", () => {
  assert.deepEqual(toTokenSplit({ inputTokens: 0, outputTokens: 0 }), []);
  assert.deepEqual(toTokenSplit({ inputTokens: 10, outputTokens: 4 }), [
    { label: "입력 토큰", count: 10 },
    { label: "출력 토큰", count: 4 },
  ]);
});

const callsByTarget = [
  { target: "SEOUL_API", callCount: 4, averageDurationMilliseconds: 500, failureCount: 1, inputTokens: null, outputTokens: null },
  { target: "LLM", callCount: 10, averageDurationMilliseconds: 2500, failureCount: 2, inputTokens: 100, outputTokens: 40 },
];

test("call target stats sort by call count and convert units", () => {
  const stats = toCallTargetStats(callsByTarget);
  assert.deepEqual(stats.map((stat) => stat.target), ["LLM", "SEOUL_API"]);
  assert.equal(stats[0].successCount, 8);
  assert.equal(stats[0].averageSeconds, 2.5);
  assert.equal(stats[0].totalTokens, 140);
  assert.equal(stats[1].totalTokens, null);
});

test("overall success rate sums every target and is null without calls", () => {
  assert.equal(toOverallSuccessRate(callsByTarget), 11 / 14);
  assert.equal(toOverallSuccessRate([]), null);
});

test("recent call points run oldest first", () => {
  const points = toRecentCallPoints([
    { createdAt: "2026-12-10T10:00:02Z", target: "LLM", durationMilliseconds: 2000, isSuccess: true },
    { createdAt: "2026-12-10T10:00:01Z", target: "LLM", durationMilliseconds: 1000, isSuccess: false },
  ]);
  assert.deepEqual(points.map((point) => point.durationSeconds), [1, 2]);
  assert.equal(points[0].isSuccess, false);
});

test("accuracy and retrieval bars skip null rates and scale to percent", () => {
  assert.deepEqual(
    toAccuracyBars({
      extractionPrecision: 0.5,
      extractionRecall: null,
      matchingPrecision: 1,
      matchingRecall: 0.25,
      matchDecisionAccuracy: null,
    }),
    [
      { label: "추출 정밀도", percent: 50 },
      { label: "대조 정확도", percent: 100 },
      { label: "대조 재현율", percent: 25 },
    ],
  );
  assert.deepEqual(
    toRetrievalBars({ hybridMatchRate: 0.8, keywordOnlyMatchRate: null }),
    [{ label: "의미 + 키워드 검색", percent: 80 }],
  );
});

test("a weekly report is empty only without videos, places and marked places", () => {
  const empty = { videoCounts: { total: 0 }, topPlaces: [], mismatchMarkedPlaces: [] };
  assert.equal(isWeeklyReportEmpty(empty), true);
  assert.equal(isWeeklyReportEmpty({ ...empty, videoCounts: { total: 1 } }), false);
  assert.equal(isWeeklyReportEmpty({ ...empty, topPlaces: [{}] }), false);
});
