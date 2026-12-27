import assert from "node:assert/strict";
import { test } from "node:test";
import { UI_LANGUAGES } from "../src/core/uiLanguages.ts";
import { hasKoreanOfficialText } from "../src/core/hasKoreanOfficialText.ts";
import { koreanOriginalNoteByLanguage } from "../src/i18n/koreanOriginalNoteMessages.ts";

// 결과 화면 공식 정보: 번역 대기·실패로 한국어가 남았는지, 안내 문구 9개 언어

const official = (overrides = {}) => ({
  contentId: "tour-1", baseId: "1", title: "Seoul Forest", summary: null, address: null, subwayInfo: null,
  operatingHours: null, latitude: null, longitude: null, availableLanguages: [], missingLanguages: [],
  sourceFetchedAt: null, ...overrides,
});

test("한국어가 아닌 화면에서 소개·운영시간·지하철·휴무에 한글이 남으면 감지", () => {
  assert.equal(hasKoreanOfficialText(official({ summary: "2005년 문을 연 서울숲" }), "de"), true);
  assert.equal(hasKoreanOfficialText(official({ operatingHours: "생태숲 : 05:30~21:30" }), "en"), true);
  assert.equal(hasKoreanOfficialText(official({ subwayInfo: "서울숲 (Bundang Line) 264m" }), "fr"), true);
  assert.equal(hasKoreanOfficialText(official({ extras: { closedDays: "연중무휴" } }), "ru"), true);
});

test("번역된 글, 한글 없는 글, 한국어 화면은 감지하지 않음", () => {
  assert.equal(hasKoreanOfficialText(official({ summary: "Opened in 2005", operatingHours: "Weekdays 09:00~18:00" }), "en"), false);
  assert.equal(hasKoreanOfficialText(official({ summary: "2005년 문을 연 서울숲" }), "ko"), false);
  assert.equal(hasKoreanOfficialText(official(), "zh-TW"), false);
});

test("한국어 원문 안내 문구는 9개 언어 모두 있고 한국어 외 언어는 한글이 없음", () => {
  for (const language of UI_LANGUAGES) {
    const note = koreanOriginalNoteByLanguage[language];
    assert.ok(note);
    if (language !== "ko") {
      assert.doesNotMatch(note, /[가-힣]/);
    }
  }
});

test("장소 이름은 화면 언어 제목 > 서버가 고른 이름, 한국어가 아닌 화면에서 한글 제목은 쓰지 않음", async () => {
  const { toLocalizedPlaceName } = await import("../src/features/traveler/toLocalizedPlaceName.ts");
  const place = (titles, displayName) => ({ displayName, official: { extras: { titles } } });
  assert.equal(toLocalizedPlaceName(place([{ language: "ja", title: "景福宮" }], "Gyeongbokgung"), "ja"), "景福宮");
  assert.equal(toLocalizedPlaceName(place([{ language: "ja", title: "경복궁" }], "Gyeongbokgung"), "ja"), "Gyeongbokgung");
  assert.equal(toLocalizedPlaceName(place([{ language: "ko", title: "경복궁" }], "경복궁"), "ko"), "경복궁");
  assert.equal(toLocalizedPlaceName({ displayName: "Seoul Forest" }, "fr"), "Seoul Forest");
});

// 번역 자동 반영: 재조회 대상 판단과 결과 합치기 (고른 장소·타임라인은 그대로)
const analysis = (overrides = {}) => ({
  shareId: "share1", uiLanguage: "de", timeline: { marker: 1 },
  places: [
    { placeMentionId: 7, displayName: "Seoul Forest", official: official({ summary: "서울숲" }) },
    { placeMentionId: 9, displayName: "Palace", official: null },
  ],
  ...overrides,
});

test("결과를 만든 언어가 화면 언어이고 한글이 남았을 때만 번역을 기다림", async () => {
  const { isWaitingForTranslation } = await import("../src/core/hasKoreanOfficialText.ts");
  assert.equal(isWaitingForTranslation(analysis(), "de"), true);
  assert.equal(isWaitingForTranslation(analysis(), "fr"), false);
  assert.equal(isWaitingForTranslation(analysis(), "ko"), false);
  assert.equal(isWaitingForTranslation(null, "de"), false);
  assert.equal(isWaitingForTranslation(analysis({ places: [{ placeMentionId: 7, displayName: "A", official: official({ summary: "Forest" }) }] }), "de"), false);
});

test("다시 읽은 결과는 같은 번호 장소의 글만 바꾸고 나머지는 그대로", async () => {
  const { mergeTranslatedPlaces } = await import("../src/core/mergeTranslatedPlaces.ts");
  const current = analysis();
  const refreshed = analysis({
    timeline: null,
    places: [
      { placeMentionId: 9, displayName: "Palace", official: null },
      { placeMentionId: 7, displayName: "Seoul-Wald", official: official({ summary: "Seoul-Wald" }) },
      { placeMentionId: 99, displayName: "New", official: null },
    ],
  });
  const merged = mergeTranslatedPlaces(current, refreshed);
  assert.deepEqual(merged.places.map((place) => place.placeMentionId), [7, 9]);
  assert.equal(merged.places[0].official.summary, "Seoul-Wald");
  assert.equal(merged.places[0].displayName, "Seoul-Wald");
  assert.equal(merged.places[1], current.places[1]);
  assert.equal(merged.timeline, current.timeline);
  assert.equal(merged.shareId, "share1");
});

test("바뀐 것이 없으면 같은 결과 객체를 돌려줘 화면이 다시 그려지지 않음", async () => {
  const { mergeTranslatedPlaces } = await import("../src/core/mergeTranslatedPlaces.ts");
  const current = analysis();
  assert.equal(mergeTranslatedPlaces(current, JSON.parse(JSON.stringify(current))), current);
});
