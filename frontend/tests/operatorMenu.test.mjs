// 개편된 메뉴 순서와 기존 관리자 북마크의 이동 경로를 검증한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isWeeklyReportView,
  operatorMenuEntries,
  readOperatorView,
  toOperatorViewSearch,
} from "../src/features/operator/operatorNavigation.ts";

test("동향이 첫 화면이고 메뉴는 네 개다", () => {
  assert.deepEqual(operatorMenuEntries.map(({ view, label }) => [view, label]), [
    ["trend", "동향"],
    ["todo", "할 일"],
    ["areas", "뜨는 지역"],
    ["analysis", "콘텐츠 분석"],
  ]);
  for (const { view } of operatorMenuEntries) {
    assert.equal(readOperatorView(toOperatorViewSearch(view)), view);
  }
  assert.equal(readOperatorView(""), "trend");
  assert.equal(readOperatorView("?view=unknown"), "trend");
  assert.equal(readOperatorView("?view=constructor"), "trend");
});

test("이전 메뉴 링크는 관련 화면으로 연다", () => {
  assert.equal(readOperatorView("?view=news"), "trend");
  assert.equal(readOperatorView("?view=festivals"), "areas");
  for (const view of ["legacy", "operations", "settings"]) {
    assert.equal(readOperatorView(`?view=${view}`), "analysis");
  }
  assert.equal(readOperatorView("?weekStart=2026-12-07"), "analysis");
});

test("주 시작일은 콘텐츠 분석 주소에만 추가한다", () => {
  const date = "2026-12-07";
  assert.deepEqual(
    operatorMenuEntries.map(({ view }) => view).filter(isWeeklyReportView),
    ["analysis"],
  );
  assert.equal(toOperatorViewSearch("trend", date), "");
  assert.equal(toOperatorViewSearch("todo", date), "?view=todo");
  assert.equal(toOperatorViewSearch("analysis", date), "?view=analysis&weekStart=2026-12-07");
});
