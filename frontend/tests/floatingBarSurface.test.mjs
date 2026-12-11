// 스크롤 머리줄 전환 검사: 기준 판정, 면 클래스(알약 <-> 평면)
import assert from "node:assert/strict";
import { test } from "node:test";
import { hasScrolledPastThreshold } from "../src/core/useHasScrolledPastTop.ts";
import {
  floatingPillSurfaceClassName,
  toFloatingBarSurfaceClassName,
} from "../src/design/floatingBarSurface.ts";

test("기준 이하로 내려가면 스크롤되지 않은 것으로 본다", () => {
  assert.equal(hasScrolledPastThreshold(0, 8), false);
  assert.equal(hasScrolledPastThreshold(8, 8), false);
  assert.equal(hasScrolledPastThreshold(9, 8), true);
});

test("스크롤 후에는 반투명 블러 알약 클래스를 쓴다", () => {
  const className = toFloatingBarSurfaceClassName(true);
  for (const token of floatingPillSurfaceClassName.split(" ")) {
    assert.ok(className.includes(token), token);
  }
});

test("맨 위에서는 투명·그림자 없음, 전환은 토큰만 쓴다", () => {
  const className = toFloatingBarSurfaceClassName(false);
  assert.ok(className.includes("bg-transparent") && className.includes("shadow-none"));
  assert.ok(className.includes("--seoulit-duration-base"));
});
