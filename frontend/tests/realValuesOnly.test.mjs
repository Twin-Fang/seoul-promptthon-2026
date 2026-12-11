// 결과 화면은 실제 값만: 값이 없으면 빈 목록·null (예시로 채우지 않음)
import assert from "node:assert/strict";
import { test } from "node:test";
import { toNowModel } from "../src/features/traveler/toNowModel.ts";
import { toResultCards } from "../src/features/traveler/toResultCards.ts";
import { toSafetyCards } from "../src/features/traveler/toSafetyCards.ts";

const labels = { visit: "가볼 만한 곳", food: "맛집·카페", events: "행사·문화", programs: "프로그램", free: "무료", paid: "유료" };
const messages = { formatWalkMinutes: (minutes) => `걸어서 ${minutes}분`, nearbyFacilityTypeText: {} };

const realtime = (dataSource) => ({
  areaName: "익선동",
  distanceMeters: 120,
  congestionLevel: "보통",
  congestionMessage: null,
  measuredAt: "2026-12-11T21:00:00+09:00",
  temperatureCelsius: 3.9,
  precipitationMessage: null,
  forecasts: [],
  dataSource,
});

test("nothing is shown when there is no real value", () => {
  assert.equal(toNowModel(null, null, null), null);
  assert.equal(toNowModel({ status: "unavailable" }, null, null), null);
  const cards = toResultCards(null, null, labels, messages, []);
  assert.deepEqual(Object.values(cards).flat(), []);
});

test("sample crowd values from an older saved result are ignored", () => {
  assert.equal(toNowModel(null, realtime("DEMO"), null), null);
  assert.equal(toNowModel(null, realtime("LIVE"), null).crowd.level, "보통");
});

test("nearby attractions and programs become cards, without the place being viewed", () => {
  const nearbyInfo = {
    facilities: [],
    restaurants: [],
    events: [],
    attractions: [
      { title: "경복궁", address: "종로구", venue: null, walkMinutes: 0 },
      { title: "창덕궁", address: "종로구", venue: null, walkMinutes: 5 },
    ],
    programs: [{ title: "한지 공예", address: "종로구", venue: "공예박물관", walkMinutes: 7 }],
  };
  const cards = toResultCards(nearbyInfo, null, labels, messages, ["경복궁"]);
  assert.deepEqual(cards.spots.map((card) => [card.title, card.description]), [["창덕궁", "걸어서 5분 · 종로구"]]);
  assert.equal(cards.programs[0].description, "걸어서 7분 · 공예박물관");
});

test("event chip shows the kind and free only when the data has them", () => {
  const event = (extra) => ({ title: "빛축제", address: null, venue: null, walkMinutes: 5, ...extra });
  const nearbyInfo = {
    facilities: [], restaurants: [], attractions: [], programs: [],
    events: [event({ subcategory: "축제-문화/예술", isFree: true }), event({ subcategory: null, isFree: null })],
  };
  const cards = toResultCards(nearbyInfo, null, labels, { ...messages, uiLanguage: "ko" }, []);
  assert.deepEqual(cards.events.map((card) => card.label), ["축제, 무료", "행사·문화"]);
});

test("safety cards come only from the toilets and tourist information the data server returned", () => {
  const facilities = [
    { type: "subway", name: "종로5가역", walkMinutes: 4, distanceMeters: 300 },
    { type: "toilet", name: "광장시장 공중화장실", walkMinutes: 1, distanceMeters: 60 },
  ];
  const safetyMessages = { ...messages, nearbyFacilityTypeText: { toilet: "공중화장실", touristInformation: "관광안내소" } };
  const sources = { toilet: "서울시 공중화장실", touristInformation: "카카오 지도" };
  const details = { formatDistance: (meters) => `${meters}m`, labels: {} };
  assert.deepEqual(toSafetyCards([], safetyMessages, sources, details), []);
  assert.deepEqual(toSafetyCards(facilities, safetyMessages, sources, details), [
    { facilityType: "toilet", kindLabel: "공중화장실", title: "광장시장 공중화장실", detailText: "걸어서 1분 · 60m", distanceMeters: 60, infoLines: [], sourceText: "서울시 공중화장실" },
  ]);
});
