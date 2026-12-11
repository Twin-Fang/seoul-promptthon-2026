// 지금 상황 카드: 행사 제목 접두어 정리, 기간 표기, 대표 행사, AI 안내 결합
import assert from "node:assert/strict";
import { test } from "node:test";
import { toCleanEventTitle, toEventPeriodText, toNowEvents } from "../src/features/traveler/toNowEvents.ts";
import { toNowModel } from "../src/features/traveler/toNowModel.ts";

const today = new Date(2026, 11, 12);

test("organization prefix in square brackets is removed, the rest stays", () => {
  assert.equal(toCleanEventTitle("[서울시] 2026년 서울청년문화패스 신청자 모집"), "2026년 서울청년문화패스 신청자 모집");
  assert.equal(toCleanEventTitle("[서울시][문화] 야간 산책"), "야간 산책");
  assert.equal(toCleanEventTitle("【서울문화재단】 겨울 축제"), "겨울 축제");
  assert.equal(toCleanEventTitle("겨울 [특별] 축제"), "겨울 [특별] 축제");
  assert.equal(toCleanEventTitle("[서울시]"), "[서울시]");
  assert.equal(toCleanEventTitle("(재)서울문화재단 공연"), "(재)서울문화재단 공연");
});

test("event period becomes a short range, today for a one-day event", () => {
  assert.equal(toEventPeriodText("2026-12-01~2026-12-31", "오늘", today), "12.01 ~ 12.31");
  assert.equal(toEventPeriodText("2026-12-12", "오늘", today), "오늘");
  assert.equal(toEventPeriodText("2026-12-20", "오늘", today), "12.20");
  assert.equal(toEventPeriodText("2026-12-20~2027-01-10", "오늘", today), "12.20 ~ 2027.01.10");
  assert.equal(toEventPeriodText("상시 운영", "오늘", today), "상시 운영");
  assert.equal(toEventPeriodText(null, "오늘", today), null);
});

test("now events keep the count, show at most two, and prefer live events", () => {
  const live = [
    { name: "[서울시] 행사 A", period: "2026-12-01~2026-12-31", place: null, url: null, isPaid: "N" },
    { name: "행사 B", period: null, place: null, url: null, isPaid: "Y" },
    { name: "행사 C", period: null, place: null, url: null },
  ];
  const result = toNowEvents(live, [{ title: "주변 행사", address: null, venue: null, walkMinutes: null }], "오늘");
  assert.equal(result.count, 3);
  assert.deepEqual(result.events.map((event) => [event.title, event.isFree]), [["행사 A", true], ["행사 B", false]]);
  const nearby = toNowEvents(null, [{ title: "[구청] 걷기 행사", isFree: true, startsOn: "2026-12-12", endsOn: "2026-12-12", address: null, venue: null, walkMinutes: null }], "오늘");
  assert.deepEqual(nearby.events, [{ title: "걷기 행사", period: "오늘", isFree: true }]);
  assert.deepEqual(toNowEvents([], [], "오늘"), { count: 0, events: [] });
});

const liveCityNow = {
  status: "ok",
  areaName: "명동 관광특구",
  crowd: { level: "여유", message: "원문", measuredAt: "2026-12-12 14:10", forecasts: [], populationMinimum: "7500", populationMaximum: "8000" },
  weather: { observedAt: "2026-12-12 14:00", temperature: "3.0", precipitationMessage: "원문" },
  air: { grade: "좋음", pm25: "18", measuredAt: "2026-12-12 14:00", station: null },
};

test("AI guide is attached only to live values and the original values stay", () => {
  const guide = { crowd: "한산해요", weather: null, air: "공기가 맑아요" };
  const model = toNowModel(liveCityNow, null, null, { nowGuide: guide });
  assert.equal(model.crowd.guide, "한산해요");
  assert.equal(model.weather.guide, null);
  assert.equal(model.air.guide, "공기가 맑아요");
  assert.deepEqual(model.crowd.populationRange, ["7500", "8000"]);
  assert.equal(model.crowd.message, "원문");
  // 안내가 없거나 실시간이 아니면 원문 그대로
  assert.equal(toNowModel(liveCityNow, null, null).crowd.guide, null);
  const fallback = toNowModel(null, { dataSource: "LIVE", congestionLevel: "보통", areaName: "a", distanceMeters: 1 }, null, { nowGuide: guide });
  assert.equal(fallback.crowd.guide, null);
});
