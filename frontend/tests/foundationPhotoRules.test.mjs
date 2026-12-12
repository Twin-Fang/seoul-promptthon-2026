import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// 재단 사진(비짓서울) 403 대응: 열린 사진만 자리를 차지해 빈 칸이 생기지 않음
const panelSource = readFileSync(new URL("../src/features/traveler/FoundationInfoPanel.tsx", import.meta.url), "utf8");

test("재단 사진은 onLoad 로 열린 것만 보인다", () => {
  assert.ok(panelSource.includes("onLoad="), "열림 확인 후 표시");
  assert.ok(!panelSource.includes('loading="lazy"'), "화면 밖에서도 열림 여부를 알 수 있어야 빈 칸이 안 남음");
});

test("서버 차단을 피하려고 요청 헤더를 바꾸지 않는다", () => {
  assert.ok(!panelSource.includes("referrerPolicy"), "원본 서버 정책을 우회하지 않음");
});
