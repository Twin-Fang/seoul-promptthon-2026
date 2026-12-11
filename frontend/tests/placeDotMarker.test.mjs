import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// 지도 장소 원 스타일 규칙: 고른 원만 크고 빛남, 움직이는 것은 그림자 투명도뿐

const routeMapCss = readFileSync(new URL("../src/design/routeMap.css", import.meta.url), "utf8");
const motionCss = readFileSync(new URL("../src/design/motion.css", import.meta.url), "utf8");
const tokensCss = readFileSync(new URL("../src/design/tokens.css", import.meta.url), "utf8");

test("place dot glow keyframes move opacity only", () => {
  const keyframes = motionCss.match(/@keyframes seoulit-place-dot-glow \{[\s\S]*?\n\}\n/)?.[0] ?? "";
  assert.ok(keyframes.length > 0);
  assert.match(keyframes, /opacity/);
  assert.doesNotMatch(keyframes, /transform|box-shadow|width|height|border/);
});

test("place dot size, border and glow timing come from tokens", () => {
  for (const tokenName of ["place-dot-size", "place-dot-border", "place-dot-glow-blur", "duration-glow"]) {
    assert.match(tokensCss, new RegExp(`--seoulit-${tokenName}:`));
  }
  assert.match(tokensCss, /--seoulit-place-dot-selected-size: 2\.125rem;/);
  assert.match(tokensCss, /--seoulit-place-dot-size: 1\.875rem;/);
});

test("only the selected place dot is large and glowing, glow stops under reduced motion", () => {
  assert.match(routeMapCss, /\.seoulit-place-dot\[data-is-selected="true"\] \{\s*--dot-size: var\(--seoulit-place-dot-selected-size\);/);
  // 선택 조건 없는 그림자 층 금지
  assert.doesNotMatch(routeMapCss, /\.seoulit-place-dot::(?:before|after)/);
  const reducedBlock = routeMapCss.slice(routeMapCss.indexOf("prefers-reduced-motion"));
  assert.match(reducedBlock, /animation: none;[\s\S]*opacity: 1;/);
});
