import assert from "node:assert/strict";
import { test } from "node:test";
import { toSafeExternalUrl } from "../src/core/toSafeExternalUrl.ts";
import { aiTranslationLabelByLanguage } from "../src/i18n/aiTranslationMessages.ts";
import { UI_LANGUAGES } from "../src/core/uiLanguages.ts";
import { parseSubwayInfo, toTransitCards } from "../src/features/traveler/toTransitCards.ts";
import { toOfficialSubwayStations } from "../src/features/traveler/toOfficialSubwayStations.ts";

// 장소 언어: 스킴 없는 홈페이지, AI 번역 문구 9개 언어, 번역된 호선·이름의 교통 카드

test("스킴 없는 홈페이지에는 https:// 를 붙임", () => {
  assert.equal(toSafeExternalUrl("www.doosanartcenter.com"), "https://www.doosanartcenter.com/");
  assert.equal(toSafeExternalUrl("doosan.co.kr/art?x=1"), "https://doosan.co.kr/art?x=1");
  assert.equal(toSafeExternalUrl("http://a.com"), "http://a.com/");
});

test("javascript: 등 다른 형식은 계속 막음", () => {
  for (const unsafe of ["javascript:alert(1)", "data:text/html,a", "mailto:a@b.com", "ftp://a.com", "localhost", "a b.com", ""]) {
    assert.equal(toSafeExternalUrl(unsafe), null);
  }
  assert.equal(toSafeExternalUrl(null), null);
});

test("AI 번역 문구는 9개 언어 모두 있음", () => {
  assert.equal(UI_LANGUAGES.length, 9);
  for (const language of UI_LANGUAGES) {
    assert.ok(aiTranslationLabelByLanguage[language]);
  }
  assert.equal(aiTranslationLabelByLanguage.ja, "AI翻訳");
  assert.equal(aiTranslationLabelByLanguage["zh-TW"], "AI翻譯");
});

test("번역된 호선 이름에서도 번호 배지를 만들고 번역한 정류장 이름을 보여 줌", () => {
  const facilities = [
    { type: "subway", name: "종로5가", walkMinutes: 2, distanceMeters: 121, attributes: { lines: ["1号線", "Línea 2", "Gyeongui-Jungang Line"] } },
    { type: "bus", name: "종로5가 지하쇼핑센터 14번출구", displayName: "Untergrund-Einkaufszentrum Ausgang 14 (종로5가 지하쇼핑센터 14번출구)", walkMinutes: 1, distanceMeters: 40 },
  ];
  const cards = toTransitCards(null, facilities, null);
  const subway = cards.find((card) => card.kind === "subway");
  assert.deepEqual(subway.lineNumbers, ["1", "2"]);
  assert.deepEqual(subway.lineNames, ["Gyeongui-Jungang Line"]);
  assert.match(cards.find((card) => card.kind === "bus").name, /\(종로5가 지하쇼핑센터 14번출구\)$/);
});

test("실시간 지하철 카드는 번역한 역 이름을 쓰고 같은 역의 시설 카드와 합쳐짐", () => {
  const cards = toTransitCards(
    { status: "ok", subwayArrivals: [{ station: "서울숲", displayStation: "Seoul Forest", line: "수인분당", direction: null, message: null }] },
    [{ type: "subway", name: "서울숲", walkMinutes: 4, distanceMeters: 300 }],
    null,
  );
  const subwayCards = cards.filter((card) => card.kind === "subway");
  assert.equal(subwayCards.length, 1);
  assert.equal(subwayCards[0].name, "Seoul Forest");
  assert.equal(subwayCards[0].walkMinutes, 4);
});

test("번역 이름이 없으면 실시간 지하철 카드는 원래 역 이름", () => {
  const [card] = toTransitCards(
    { status: "ok", subwayArrivals: [{ station: "서울숲", line: "2호선", direction: null, message: null }] }, [], null,
  );
  assert.equal(card.name, "서울숲");
});

test("화면 언어로 바뀐 지하철 안내의 노선은 번호 배지와 노선 이름으로 나눔 (한국어 노선명 없음)", () => {
  const japanese = parseSubwayInfo("홍대입구 (2号線, 京義・中央線) 241m");
  assert.deepEqual(japanese, { lineNumbers: ["2"], lineNames: ["京義・中央線"], name: "홍대입구", exitNumber: null, distanceMeters: 241 });
  const english = parseSubwayInfo("Hongdae (Line 2, Gyeongui-Jungang Line) 241m");
  assert.deepEqual(english.lineNumbers, ["2"]);
  assert.deepEqual(english.lineNames, ["Gyeongui-Jungang Line"]);
  const [station] = toOfficialSubwayStations("홍대입구 (2号線, 京義・中央線) 241m");
  assert.deepEqual(station, { lineNumbers: ["2"], stationText: "홍대입구 241m" });
  // 번호 노선이 없는 괄호는 노선 표기가 아니라 그대로
  assert.equal(toOfficialSubwayStations("서울역 (신한은행 앞) 100m")[0].stationText, "서울역 (신한은행 앞) 100m");
});
