import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// 장소 카드 분류 칩: 말줄임(#517)과 시간 겹침(#423)이 다시 생기지 않게 소스 규칙으로 고정
const rowSource = readFileSync(new URL("../src/features/traveler/PlaceTimelineRow.tsx", import.meta.url), "utf8");

test("분류 칩 글자는 말줄임 대신 줄바꿈으로 전부 보인다", () => {
  assert.ok(!/\btruncate\b/.test(rowSource), "truncate 로 분류 이름을 자르지 않음");
  assert.ok(rowSource.includes("[overflow-wrap:anywhere]"), "긴 한 단어도 칩 안에서 꺾임");
});

test("분류 칩과 시간 줄은 넘치면 줄이 바뀌어 겹치지 않는다", () => {
  assert.ok(rowSource.includes("flex-wrap items-start justify-between"), "칩·시간 줄바꿈 허용");
  assert.ok(rowSource.includes("max-w-full"), "칩이 카드 폭을 넘지 않음");
});
