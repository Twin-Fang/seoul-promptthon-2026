// 운영자 메뉴 구조 검사: 화면 3개 분할, 메뉴 순서, 예전 주소 호환, 주 시작일 쿼리
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isWeeklyReportView,
  operatorMenuEntries,
  readOperatorView,
  toAvailableOperatorView,
  toOperatorViewSearch,
  toVisibleMenuEntries,
} from "../src/features/operator/operatorNavigation.ts";

const allAvailable = { isNewsAvailable: true, isAreasAvailable: true };

test("menu order puts the three analysis views after news", () => {
  assert.deepEqual(
    toVisibleMenuEntries(allAvailable).map((entry) => entry.view),
    ["trend", "todo", "areas", "festivals", "news", "analysis", "operations", "settings"],
  );
});

test("unavailable areas and news leave the other menus in order", () => {
  assert.deepEqual(
    toVisibleMenuEntries({ isNewsAvailable: false, isAreasAvailable: false }).map((entry) => entry.view),
    ["trend", "todo", "analysis", "operations", "settings"],
  );
  assert.deepEqual(
    operatorMenuEntries.map((entry) => entry.label),
    ["동향", "할 일", "콘텐츠 분석", "운영·비용", "설정·연동"],
  );
});

test("no menu entry is called legacy any more", () => {
  assert.ok(toVisibleMenuEntries(allAvailable).every((entry) => entry.view !== "legacy"));
});

test("view query values open their screens and legacy maps to analysis", () => {
  assert.equal(readOperatorView("?view=analysis"), "analysis");
  assert.equal(readOperatorView("?view=operations"), "operations");
  assert.equal(readOperatorView("?view=settings"), "settings");
  assert.equal(readOperatorView("?view=legacy"), "analysis");
  assert.equal(readOperatorView("?weekStart=2026-12-07"), "analysis");
  assert.equal(readOperatorView("?view=operations&weekStart=2026-12-07"), "operations");
});

test("weekly report views are analysis, operations and settings only", () => {
  assert.deepEqual(
    ["trend", "todo", "areas", "festivals", "news", "analysis", "operations", "settings"].filter(isWeeklyReportView),
    ["analysis", "operations", "settings"],
  );
});

test("view search appends the week start only for weekly views", () => {
  assert.equal(toOperatorViewSearch("todo", "2026-12-07"), "");
  assert.equal(toOperatorViewSearch("trend", "2026-12-07"), "?view=trend");
  assert.equal(toOperatorViewSearch("analysis"), "?view=analysis");
  assert.equal(toOperatorViewSearch("operations", "2026-12-07"), "?view=operations&weekStart=2026-12-07");
  assert.equal(readOperatorView(toOperatorViewSearch("settings", "2026-12-07")), "settings");
});

test("the new views are always available", () => {
  const noExtras = { isNewsAvailable: false, isAreasAvailable: false };
  for (const view of ["analysis", "operations", "settings"]) {
    assert.equal(toAvailableOperatorView(view, noExtras), view);
  }
});
