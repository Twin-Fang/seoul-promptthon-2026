import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { toLanguageColor } from "../src/core/languageColors.ts";
import { DEFAULT_TABLE_PAGE_SIZE, parseTablePageSize } from "../src/core/tablePageSize.ts";
import { toKoreanNeighborhoodName } from "../src/features/operator/todo/neighborhoodLabel.ts";

// 관리자 표 한 쪽 건수, 언어별 색(대비 4.5:1), 영어 지역명 한국어 표기 (#432)

const LANGUAGE_CODES = ["ko", "en", "ja", "zh-cn", "zh-tw", "es", "fr", "de", "ru", "ms"];
const languageTokenCss = readFileSync(new URL("../src/design/languageTokens.css", import.meta.url), "utf8");

const toRgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
const toLuminance = (rgb) => {
  const [red, green, blue] = rgb.map((channel) => {
    const ratio = channel / 255;
    return ratio <= 0.03928 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const toContrast = (first, second) => {
  const [lighter, darker] = [toLuminance(first), toLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};
const readPair = (name) => {
  const match = languageTokenCss.match(new RegExp(`--seoulit-language-${name}:\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)`));
  assert.ok(match, name);
  return { light: toRgb(match[1]), dark: toRgb(match[2]) };
};

test("한 쪽 건수는 10·20·50 중 하나, 그 밖은 기본 20", () => {
  assert.equal(DEFAULT_TABLE_PAGE_SIZE, 20);
  for (const size of ["10", "20", "50"]) assert.equal(parseTablePageSize(size), Number(size));
  for (const wrong of [null, "", "7", "abc", "100"]) assert.equal(parseTablePageSize(wrong), 20);
});

test("언어 10개는 서로 다른 점 색 클래스를 가짐, 모르는 언어는 회색", () => {
  const classNames = LANGUAGE_CODES.map((code) => toLanguageColor(code).backgroundClassName);
  assert.equal(new Set(classNames).size, LANGUAGE_CODES.length);
  assert.equal(toLanguageColor("zh").backgroundClassName, toLanguageColor("zh-CN").backgroundClassName);
  assert.equal(toLanguageColor("xx").backgroundClassName, "bg-border-strong");
});

test("언어 태그 글자는 라이트·다크 모두 대비 4.5:1 이상", () => {
  const surface = { light: [255, 255, 255], dark: [0x1b, 0x1b, 0x1e] };
  for (const code of LANGUAGE_CODES) {
    const dot = readPair(`${code}-dot`);
    const text = readPair(`${code}-text`);
    for (const mode of ["light", "dark"]) {
      const tagBackground = dot[mode].map((channel, index) => channel * 0.18 + surface[mode][index] * 0.82);
      assert.ok(toContrast(text[mode], tagBackground) >= 4.5, `${code} ${mode}`);
    }
  }
});

test("영어로 뽑힌 자치구 이름도 한국어로 표시", () => {
  assert.equal(toKoreanNeighborhoodName("Gangseo"), "강서");
  assert.equal(toKoreanNeighborhoodName("Gangseo-gu"), "강서");
  assert.equal(toKoreanNeighborhoodName("강서"), "강서");
});
