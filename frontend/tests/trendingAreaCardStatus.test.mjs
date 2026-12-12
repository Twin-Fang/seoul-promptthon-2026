import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { toTrendingAreaCardStatus } from "../src/features/operator/trend/trendSummary.ts";

// 한눈에 보기 뜨는 지역 카드 상태 (#408)
test("값이 없고 오류도 없으면 불러오는 중, 오류가 있으면 실패로 구분한다", () => {
  assert.equal(toTrendingAreaCardStatus(null, false), "loading");
  assert.equal(toTrendingAreaCardStatus(null, true), "failed");
});

test("데이터 서버가 답하지 않은 응답은 '없음'이 아니라 받을 수 없음으로 구분한다", () => {
  assert.equal(toTrendingAreaCardStatus({ isAvailable: false, areas: [] }, false), "unavailable");
  assert.equal(toTrendingAreaCardStatus({ isAvailable: true, areas: [] }, false), "ready");
});

test("이미 받은 값이 있으면 다시 불러오다 실패해도 값을 그대로 보인다", () => {
  assert.equal(toTrendingAreaCardStatus({ isAvailable: true, areas: [] }, true), "ready");
});

test("뜨는 지역은 할 일이 끝나길 기다리지 않고 동시에 불러온다", () => {
  const shellSource = readFileSync(new URL("../src/features/operator/OperatorShell.tsx", import.meta.url), "utf8");
  assert.match(shellSource, /useRemoteResource\(fetchOperatorAreas\)/);
  assert.doesNotMatch(shellSource, /hasTodosFinished \? fetchOperatorAreas/);
});
