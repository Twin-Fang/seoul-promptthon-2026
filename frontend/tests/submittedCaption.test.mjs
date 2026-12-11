// 결과 화면(compact)은 캡션 칸이 없으므로 숨은 이전 캡션을 새 요청에 보내지 않음
import assert from "node:assert/strict";
import { test } from "node:test";
import { toSubmittedCaptionText } from "../src/features/traveler/toSubmittedCaptionText.ts";

test("hero keeps the typed caption and the link-box description", () => {
  assert.equal(toSubmittedCaptionText({ isHero: true, typedCaptionText: "성수 카페", fieldCaptionText: " 메모 " }), "성수 카페\n메모");
  assert.equal(toSubmittedCaptionText({ isHero: true, typedCaptionText: undefined, fieldCaptionText: "" }), null);
});

test("compact drops the hidden previous caption but keeps what was typed in the link box", () => {
  assert.equal(toSubmittedCaptionText({ isHero: false, typedCaptionText: undefined, fieldCaptionText: "이전 영상 캡션" }), null);
  assert.equal(toSubmittedCaptionText({ isHero: false, typedCaptionText: "성수 카페", fieldCaptionText: "이전 영상 캡션" }), "성수 카페");
});
