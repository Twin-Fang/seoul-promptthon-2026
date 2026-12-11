import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// 지도 장소 원 스타일 규칙: 크기는 고정, 움직이는 것은 그림자 투명도뿐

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
  assert.match(tokensCss, /--seoulit-place-dot-size: 2\.125rem;/);
});

test("place dot size does not depend on selection and glow stops under reduced motion", () => {
  assert.doesNotMatch(routeMapCss, /\.seoulit-place-dot\[data-is-selected[^{]*\{[^}]*(?:width|height|border)/);
  const reducedBlock = routeMapCss.slice(routeMapCss.indexOf("prefers-reduced-motion"));
  assert.match(reducedBlock, /animation: none;[\s\S]*opacity: 1;/);
});
