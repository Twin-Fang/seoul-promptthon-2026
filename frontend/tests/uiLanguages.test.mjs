// 화면 언어 목록·브라우저 언어 매핑·저장값 검증 검사
import assert from "node:assert/strict";
import vm from "node:vm";
import { test } from "node:test";
import { prepaintScript } from "../src/core/prepaintScript.ts";
import {
  detectUiLanguage,
  isUiLanguage,
  resolveUiLanguage,
  toHtmlLang,
  toNativeLanguageName,
  toUiLanguageFromBrowserTag,
  UI_LANGUAGES,
} from "../src/core/uiLanguages.ts";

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
