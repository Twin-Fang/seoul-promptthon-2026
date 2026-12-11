// 편의와 안전 카드: 종류 > 아이콘, 종류마다 가까운 순 3곳까지 바로 보임
import assert from "node:assert/strict";
import { test } from "node:test";
import { splitVisibleSafetyCards, toSafetyCards, toSafetyFacilityIconName } from "../src/features/traveler/toSafetyCards.ts";

const messages = { formatWalkMinutes: (minutes) => `걸어서 ${minutes}분`, nearbyFacilityTypeText: { toilet: "화장실", touristInformation: "관광안내소" } };
const sources = { toilet: "서울시 공중화장실", touristInformation: "카카오 지도" };
const details = { formatDistance: (meters) => `${meters}m`, labels: {} };
const facility = (type, name, distanceMeters) => ({ type, name, walkMinutes: 1, distanceMeters });

test("each facility kind has its own icon and an unknown kind falls back to a pin", () => {
  assert.equal(toSafetyFacilityIconName("toilet"), "toilet");
  assert.equal(toSafetyFacilityIconName("touristInformation"), "info");
  assert.equal(toSafetyFacilityIconName("aed"), "mapPin");
});

test("cards are grouped by kind and sorted nearest first", () => {
  const cards = toSafetyCards(
    [facility("touristInformation", "안내소", 50), facility("toilet", "먼 화장실", 300), facility("toilet", "가까운 화장실", 60), facility("bus", "정류장", 10)],
    messages, sources, details,
  );
  assert.deepEqual(cards.map((card) => card.title), ["가까운 화장실", "먼 화장실", "안내소"]);
});

test("only the nearest three of each kind are visible, the rest are folded", () => {
  const toilets = [10, 20, 30, 40, 50].map((meters) => facility("toilet", `화장실${meters}`, meters));
  const cards = toSafetyCards([...toilets, facility("touristInformation", "안내소", 5)], messages, sources, details);
  const { visibleCards, hiddenCards } = splitVisibleSafetyCards(cards);
  assert.deepEqual(visibleCards.map((card) => card.title), ["화장실10", "화장실20", "화장실30", "안내소"]);
  assert.deepEqual(hiddenCards.map((card) => card.title), ["화장실40", "화장실50"]);
});
