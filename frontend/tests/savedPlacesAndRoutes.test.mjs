import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAppearanceTime, toPlaceShortsKey } from "../src/features/traveler/toPlaceShortsRequest.ts";
import { mergeSavedPlaceDetail, parseSavedPlaceDetails, toSecureImageUrl } from "../src/core/savedPlaceDetails.ts";
import { migrateLegacySavedPlace, toSavedPlaceKey } from "../src/core/savedPlaceKeys.ts";
import { emptyTravelerProfile, parseTravelerProfile, toggleInList, toggleSingle } from "../src/features/profile/travelerProfile.ts";
import { readShareIdFromPath, toSharedResultPath } from "../src/core/routes.ts";
import vm from "node:vm";
import { prepaintScript } from "../src/core/prepaintScript.ts";
import { UI_LANGUAGES, detectUiLanguage, isUiLanguage, resolveUiLanguage, toHtmlLang, toNativeLanguageName, toUiLanguageFromBrowserTag } from "../src/core/uiLanguages.ts";
import { toSubmittedCaptionText } from "../src/features/traveler/toSubmittedCaptionText.ts";

// placeShortsRequest
{
// 장소별 쇼츠 조회 키·시점 표기

test("matched place uses the official key, others use a normalized name key", () => {
  assert.equal(toPlaceShortsKey({ matchStatus: "MATCHED", official: { baseId: "abc" }, displayName: "경복궁", nameOriginal: "x" }), "official:abc");
  assert.equal(
    toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "Gamkkot-dang Cafe!", nameOriginal: "감꽃당" }),
    "name:gamkkotdangcafe",
  );
  assert.equal(toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "!!", nameOriginal: "감꽃당" }), "name:감꽃당");
  assert.equal(toPlaceShortsKey({ matchStatus: "UNVERIFIED", official: null, displayName: "", nameOriginal: "" }), null);
});

test("appearance seconds become m:ss", () => {
  assert.equal(formatAppearanceTime(5), "0:05");
  assert.equal(formatAppearanceTime(125), "2:05");
});
}

// savedPlaceDetails
{
// 저장 장소 표시 값 검사: 해석(깨진 값 버림), 병합(빈 값은 기존 유지)

test("저장값이 없거나 깨졌으면 빈 값", () => {
  assert.deepEqual(parseSavedPlaceDetails("[]"), {});
  assert.deepEqual(parseSavedPlaceDetails("{broken"), {});
  assert.equal(parseSavedPlaceDetails('{"청계천":{"category":"??"}}')["청계천"].category, "ATTRACTION");
});

test("새 값이 비어 있으면 기존 사진·분류 문구를 유지", () => {
  const previous = { placeId: null, placeName: null, category: "EVENT", label: "축제", labelLanguage: "ko", imageUrl: "https://a", source: "tourApi", shareId: null, placeMentionId: null, placeOriginKind: null };
  const merged = mergeSavedPlaceDetail(previous, { placeId: null, placeName: null, category: "EVENT", label: null, labelLanguage: null, imageUrl: null, source: null, shareId: null, placeMentionId: null, placeOriginKind: null });
  assert.deepEqual(merged, previous);
});
}

// savedPlaceKeys
{
// 저장 키 검사: 식별자 우선, 예전 이름 키 이전, http 사진 https 변환

const detail = { placeId: null, placeName: null, category: "ATTRACTION", label: null, labelLanguage: null, imageUrl: "https://a", source: null };

test("식별자가 있으면 id 키, 없거나 비면 이름", () => {
  assert.equal(toSavedPlaceKey("123", "청계천"), "id:123");
  assert.equal(toSavedPlaceKey(null, "청계천"), "청계천");
  assert.equal(toSavedPlaceKey("", "청계천"), "청계천");
});

test("예전 이름 키는 식별자 키로 옮기고 표시 값도 따라감", () => {
  const moved = migrateLegacySavedPlace({ savedKeys: ["남산", "청계천"], details: { 청계천: detail } }, "청계천", "id:1");
  assert.deepEqual(moved.savedKeys, ["남산", "id:1"]);
  assert.deepEqual(Object.keys(moved.details), ["id:1"]);
});

test("옮길 것이 없거나 이미 새 키가 있으면 중복 없이 처리", () => {
  assert.equal(migrateLegacySavedPlace({ savedKeys: ["남산"], details: {} }, "청계천", "id:1"), null);
  assert.equal(migrateLegacySavedPlace({ savedKeys: ["남산"], details: {} }, "남산", "남산"), null);
  const merged = migrateLegacySavedPlace({ savedKeys: ["청계천", "id:1"], details: { 청계천: detail } }, "청계천", "id:1");
  assert.deepEqual(merged.savedKeys, ["id:1"]);
});

test("http 사진은 https 로, 그 외 형식은 버림", () => {
  assert.equal(toSecureImageUrl("http://a/b.jpg"), "https://a/b.jpg");
  assert.equal(toSecureImageUrl("data:x"), null);
  const parsed = parseSavedPlaceDetails('{"청계천":{"imageUrl":"http://a/b.jpg"}}');
  assert.equal(parsed["청계천"].imageUrl, "https://a/b.jpg");
});
}

// travelerProfile
{
// 내 정보 저장값 검사: 모르는 값은 버리고, 선택은 눌러서 켜고 끔

test("missing or broken stored text gives an empty profile", () => {
  assert.deepEqual(parseTravelerProfile(null), emptyTravelerProfile);
  assert.deepEqual(parseTravelerProfile("{not json"), emptyTravelerProfile);
  assert.deepEqual(parseTravelerProfile("null"), emptyTravelerProfile);
});

test("only known values are kept", () => {
  const stored = JSON.stringify({
    countryCode: "JP",
    ageGroup: "twenties",
    gender: "robot",
    interests: ["cafe", "nope", "nightView"],
    conditions: "budget",
  });
  assert.deepEqual(parseTravelerProfile(stored), {
    countryCode: "JP",
    ageGroup: "twenties",
    gender: null,
    interests: ["cafe", "nightView"],
    conditions: [],
  });
});

test("pressing a selected choice again clears it", () => {
  assert.equal(toggleSingle(null, "twenties"), "twenties");
  assert.equal(toggleSingle("twenties", "twenties"), null);
  assert.deepEqual(toggleInList(["cafe"], "food"), ["cafe", "food"]);
  assert.deepEqual(toggleInList(["cafe", "food"], "cafe"), ["food"]);
});
}

// routes
{
// 화면 경로 검사: 결과 ID <> 결과 주소

test("a result has one address built from its share id", () => {
  assert.equal(toSharedResultPath("mockShare0000001"), "/r/mockShare0000001");
  assert.equal(readShareIdFromPath("/r/mockShare0000001"), "mockShare0000001");
  assert.equal(readShareIdFromPath(toSharedResultPath("a b/c")), "a b/c");
});

test("other addresses are not result addresses", () => {
  assert.equal(readShareIdFromPath("/"), null);
  assert.equal(readShareIdFromPath("/r/"), null);
  assert.equal(readShareIdFromPath("/admin"), null);
});
}

// uiLanguages
{
// 화면 언어 목록·브라우저 언어 매핑·저장값 검증 검사

test("the list holds the nine languages in menu order", () => {
  assert.deepEqual([...UI_LANGUAGES], ["ko", "en", "ja", "zh-CN", "zh-TW", "es", "fr", "de", "ru"]);
  assert.equal(toNativeLanguageName("ja"), "日本語");
  assert.equal(toNativeLanguageName("ru"), "Русский");
  assert.equal(toHtmlLang("zh-TW"), "zh-TW");
});

test("browser tags map to a supported language", () => {
  assert.equal(toUiLanguageFromBrowserTag("ko-KR"), "ko");
  assert.equal(toUiLanguageFromBrowserTag("fr-CA"), "fr");
  assert.equal(toUiLanguageFromBrowserTag("zh-TW"), "zh-TW");
  assert.equal(toUiLanguageFromBrowserTag("zh-HK"), "zh-TW");
  assert.equal(toUiLanguageFromBrowserTag("zh-Hant-TW"), "zh-TW");
  assert.equal(toUiLanguageFromBrowserTag("zh-Hans-CN"), "zh-CN");
  assert.equal(toUiLanguageFromBrowserTag("zh"), "zh-CN");
  assert.equal(toUiLanguageFromBrowserTag("pt-BR"), null);
});

test("unsupported browsers fall back to en, Korean stays ko", () => {
  assert.equal(detectUiLanguage(["pt-BR", "ja-JP"]), "ja");
  assert.equal(detectUiLanguage(["pt-BR"]), "en");
  assert.equal(detectUiLanguage([]), "en");
  assert.equal(detectUiLanguage(["ko-KR", "en-US"]), "ko");
});

test("stored values are validated against the list", () => {
  assert.equal(isUiLanguage("en"), true);
  assert.equal(isUiLanguage("ko"), true);
  assert.equal(isUiLanguage("zh"), false);
  assert.equal(resolveUiLanguage("en", ["ko-KR"]), "en");
  assert.equal(resolveUiLanguage("de", ["ko-KR"]), "de");
  assert.equal(resolveUiLanguage("garbage", ["ko-KR"]), "ko");
  assert.equal(resolveUiLanguage(null, ["pt-BR"]), "en");
});

// 첫 그리기 전 스크립트가 같은 규칙으로 보류 표시를 정하는지
function readsPrepaintHold(storedLanguage, browserTags) {
  const attributes = {};
  const sandbox = {
    document: { documentElement: { setAttribute: (name, value) => (attributes[name] = value) } },
    location: { pathname: "/", search: "" },
    localStorage: { getItem: (key) => (key === "seoulit.uiLanguage" ? storedLanguage : null) },
    sessionStorage: { getItem: () => null },
    navigator: { languages: browserTags },
  };
  vm.runInNewContext(prepaintScript, sandbox);
  return attributes["data-prepaint"] === "pending";
}

test("prepaint script holds the first paint only when the language is not en", () => {
  assert.equal(readsPrepaintHold("en", ["ko-KR"]), false);
  assert.equal(readsPrepaintHold("ja", ["en-US"]), true);
  assert.equal(readsPrepaintHold(null, ["zh-HK"]), true);
  assert.equal(readsPrepaintHold("garbage", ["pt-BR"]), false);
  assert.equal(readsPrepaintHold(null, ["ko-KR"]), true);
});
}

// submittedCaption
{
// 결과 화면(compact)은 캡션 칸이 없으므로 숨은 이전 캡션을 새 요청에 보내지 않음

test("hero keeps the typed caption and the link-box description", () => {
  assert.equal(toSubmittedCaptionText({ isHero: true, typedCaptionText: "성수 카페", fieldCaptionText: " 메모 " }), "성수 카페\n메모");
  assert.equal(toSubmittedCaptionText({ isHero: true, typedCaptionText: undefined, fieldCaptionText: "" }), null);
});

test("compact drops the hidden previous caption but keeps what was typed in the link box", () => {
  assert.equal(toSubmittedCaptionText({ isHero: false, typedCaptionText: undefined, fieldCaptionText: "이전 영상 캡션" }), null);
  assert.equal(toSubmittedCaptionText({ isHero: false, typedCaptionText: "성수 카페", fieldCaptionText: "이전 영상 캡션" }), "성수 카페");
});
}
