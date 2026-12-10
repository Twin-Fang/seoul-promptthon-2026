// 타이핑 반복 애니메이션 계산 검사: 몇 번째 문장의 몇 글자가 보이는지
import assert from "node:assert/strict";
import { test } from "node:test";
import { toTypingFrame } from "../src/features/home/toTypingFrame.ts";

// 문장당 틱 수 = 글자 수 + 머무는 틱 3
const texts = ["ab", "경복궁"];

test("characters appear one per tick", () => {
  assert.deepEqual(toTypingFrame(texts, 0, 3), { textIndex: 0, visibleText: "", isComplete: false });
  assert.deepEqual(toTypingFrame(texts, 1, 3), { textIndex: 0, visibleText: "a", isComplete: false });
  assert.deepEqual(toTypingFrame(texts, 2, 3), { textIndex: 0, visibleText: "ab", isComplete: true });
});

test("the full text is held, then the next text starts", () => {
  assert.equal(toTypingFrame(texts, 4, 3).visibleText, "ab");
  assert.deepEqual(toTypingFrame(texts, 5, 3), { textIndex: 1, visibleText: "", isComplete: false });
  assert.equal(toTypingFrame(texts, 7, 3).visibleText, "경복");
});

test("after the last text it starts over", () => {
  assert.deepEqual(toTypingFrame(texts, 11, 3), toTypingFrame(texts, 0, 3));
});
