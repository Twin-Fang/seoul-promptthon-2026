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

// 번역 응답으로 장소 글만 바뀔 때 지도가 다시 만들어져 확대·중심이 초기화되지 않게 고정 (#519)
const dotElementModule = await import("../src/design/maps/placeDotElement.ts");
const leafletMapSource = readFileSync(new URL("../src/design/components/PlaceDotMap.tsx", import.meta.url), "utf8");
const googleMapSource = readFileSync(new URL("../src/design/components/GooglePlaceDotMap.tsx", import.meta.url), "utf8");

test("지도 다시 만들기 키는 이름이 바뀌어도 같고 좌표·색이 바뀌면 달라진다", () => {
  const dot = { id: 1, latitude: 37.5, longitude: 127, colorClassName: "bg-a", label: "서울숲" };
  const key = dotElementModule.toPlaceDotGeometryKey([dot]);
  assert.equal(dotElementModule.toPlaceDotGeometryKey([{ ...dot, label: "Seoul Forest" }]), key);
  assert.notEqual(dotElementModule.toPlaceDotGeometryKey([{ ...dot, latitude: 37.6 }]), key);
  assert.notEqual(dotElementModule.toPlaceDotGeometryKey([{ ...dot, colorClassName: "bg-b" }]), key);
  assert.notEqual(dotElementModule.toPlaceDotGeometryKey([{ ...dot, id: 2 }]), key);
});

test("두 지도 모두 장소 배열이 아니라 위치 키로만 지도를 다시 만든다", () => {
  assert.match(leafletMapSource, /\}, \[geometryKey\]\);/);
  assert.match(googleMapSource, /\}, \[apiKey, language, geometryKey\]\);/);
  assert.match(leafletMapSource, /const dots = latestDotsRef\.current;/);
  assert.match(googleMapSource, /const dots = latestDotsRef\.current;/);
  assert.doesNotMatch(googleMapSource, /\[apiKey, language, dots\]/);
});
