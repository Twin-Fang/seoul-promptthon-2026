// "가는 방법" 카드: 실제 값만, 없는 노선·출구는 생략
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSubwayInfo, splitTransitCards, toTransitCards } from "../src/features/traveler/toTransitCards.ts";

test("official subway text becomes line, station and exit", () => {
  assert.deepEqual(parseSubwayInfo("1호선 종로5가역 8번 출구"), { lineNumbers: ["1"], name: "종로5가역", exitNumber: "8", distanceMeters: null });
  assert.deepEqual(parseSubwayInfo("지하철 1호선 종로5가역 8번 출구,  62m"), { lineNumbers: ["1"], name: "종로5가역", exitNumber: "8", distanceMeters: 62 });
  assert.deepEqual(parseSubwayInfo("Subway Line 1/ 3/ 5  Jongno 3-ga Station  Exit 4 ,    209m"), {
    lineNumbers: ["1", "3", "5"],
    name: "Jongno 3-ga Station",
    exitNumber: "4",
    distanceMeters: 209,
  });
  assert.deepEqual(parseSubwayInfo("걸어서 가까움"), { lineNumbers: [], name: "걸어서 가까움", exitNumber: null, distanceMeters: null });
});

test("official subway line with trailing distance becomes badge, name and distance", () => {
  assert.deepEqual(parseSubwayInfo("Euljiro 4(sa)-ga (2호선, 5호선) 386m\nJongno 5(o)-ga (1호선) 202m"), {
    lineNumbers: ["2", "5"],
    name: "Euljiro 4(sa)-ga",
    exitNumber: null,
    distanceMeters: 386,
  });
  const [card] = toTransitCards(null, [], "Jongno 5(o)-ga (1호선) 202m");
  assert.deepEqual([card.name, card.lineNumbers, card.distanceMeters, card.isOfficialSource], ["Jongno 5(o)-ga", ["1"], 202, true]);
});

test("bike station number prefix is dropped and facility cards use the official source", () => {
  const [card] = toTransitCards({ status: "ok", bikeStations: [{ name: "453. 종로오가 지하쇼핑센터 14번출구", distanceMeters: 100, availableBikes: 7, totalRacks: 10 }] }, [], null);
  assert.deepEqual([card.name, card.isLive, card.isOfficialSource], ["종로오가 지하쇼핑센터 14번출구", true, false]);
  const [facilityCard] = toTransitCards(null, [{ type: "bus", name: "창덕궁 앞", walkMinutes: 3, distanceMeters: 160 }], null);
  assert.equal(facilityCard.isOfficialSource, true);
});

test("live arrivals, walking time and exit are merged into one station card", () => {
  const cards = toTransitCards(
    { status: "ok", subwayArrivals: [{ station: "종로5가", line: "1", direction: "시청 방면", message: "3분 후 도착" }] },
    [{ type: "subway", name: "종로5가역", walkMinutes: 3, distanceMeters: 180 }],
    "1호선 종로5가역 8번 출구",
  );
  assert.equal(cards.length, 1);
  assert.deepEqual(
    [cards[0].lineNumbers, cards[0].exitNumber, cards[0].walkMinutes, cards[0].isLive, cards[0].rows],
    [["1"], "8", 3, true, [{ label: "시청 방면", valueText: "3분 후 도착" }]],
  );
});

test("nothing is invented without data", () => {
  assert.deepEqual(toTransitCards(null, [], null), []);
  const [card] = toTransitCards(null, [{ type: "bus", name: "창덕궁 앞", walkMinutes: 3, distanceMeters: 160 }], null);
  assert.deepEqual([card.isLive, card.lineNumbers, card.rows, card.exitNumber], [false, [], [], null]);
});

test("every card is kept, first one per mode leads, zero inventory is preserved", () => {
  const cards = toTransitCards({
    status: "ok",
    subwayArrivals: [
      { station: "동대문", line: "4", direction: null, message: "곧 도착" },
      { station: "종로5가", line: "1", direction: "시청 방면", message: "3분 후 도착" },
    ],
    busStops: [
      { name: "광장시장", distanceMeters: 80, arrivals: [{ route: "101", routeType: "간선", firstArrival: "4분 후 도착" }] },
      { name: "종로5가", distanceMeters: 120, arrivals: [] },
    ],
    bikeStations: [{ name: "종로5가역 대여소", distanceMeters: 100, availableBikes: 0, totalRacks: 15 }],
    parkingLots: [{ name: "시장 주차장", distanceMeters: 200, capacity: 120, parkedCount: 23 }],
  }, [], "1호선 종로5가역 8번 출구");

  assert.deepEqual(cards.map((card) => card.kind), ["subway", "bus", "bike", "parking", "subway", "bus"]);
  assert.equal(cards[0].name, "종로5가");
  assert.equal(cards[1].rows[0].routeType, "간선");
  assert.deepEqual([cards[2].availableBikes, cards[2].bikeCapacity], [0, 15]);
  assert.deepEqual([cards[3].parkedCount, cards[3].parkingCapacity, cards[3].parkingFee], [23, 120, undefined]);
});

test("station names are matched exactly, so Seoul Forest never takes Seoul Station's exit", () => {
  const cards = toTransitCards(
    null,
    [{ type: "subway", name: "서울숲역", walkMinutes: 4, distanceMeters: 300 }],
    "1호선 서울역 2번 출구",
  );
  const forest = cards.find((card) => card.name === "서울숲역");
  assert.equal(forest?.exitNumber ?? null, null);
  assert.deepEqual(forest?.lineNumbers ?? [], []);
  // 재단 안내 역은 별도 카드로 맨 앞에 남음
  assert.equal(cards[0].name, "서울역");
});

test("bus stop number, destination and both arrivals are kept", () => {
  const [card] = toTransitCards({
    status: "ok",
    busStops: [{ name: "광장시장", stopNumber: "01915", distanceMeters: 40, arrivals: [{ route: "TOUR11", direction: "동대문", firstArrival: "3분", secondArrival: "9분" }] }],
  }, [], null);
  assert.deepEqual([card.stopNumber, card.rows], ["01915", [{ label: "TOUR11", valueText: "3분 · 9분", routeType: undefined, directionText: "동대문" }]]);
});

const sampleCard = (kind, name) => ({ kind, name, lineNumbers: [], exitNumber: null, walkMinutes: null, distanceMeters: null, rows: [], isLive: false, isOfficialSource: false });
const toNames = (cards) => cards.map((card) => card.name);

test("split: subway 2 + bus 1 + bike 1 are primary, the rest fold", () => {
  const cards = [
    sampleCard("subway", "S1"), sampleCard("bus", "B1"), sampleCard("bike", "K1"), sampleCard("parking", "P1"),
    sampleCard("subway", "S2"), sampleCard("subway", "S3"), sampleCard("bus", "B2"), sampleCard("bike", "K2"),
  ];
  const { primaryCards, foldedCards } = splitTransitCards(cards);
  assert.deepEqual(toNames(primaryCards), ["S1", "S2", "B1", "K1"]);
  assert.deepEqual(toNames(foldedCards), ["P1", "S3", "B2", "K2"]);
});

test("split: single subway, no bike", () => {
  const { primaryCards, foldedCards } = splitTransitCards([sampleCard("subway", "S1"), sampleCard("bus", "B1")]);
  assert.deepEqual(toNames(primaryCards), ["S1", "B1"]);
  assert.deepEqual(foldedCards, []);
});

test("split: parking only keeps the first parking visible", () => {
  const { primaryCards, foldedCards } = splitTransitCards([sampleCard("parking", "P1"), sampleCard("parking", "P2")]);
  assert.deepEqual([toNames(primaryCards), toNames(foldedCards)], [["P1"], ["P2"]]);
  assert.deepEqual(splitTransitCards([]), { primaryCards: [], foldedCards: [] });
});
