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
