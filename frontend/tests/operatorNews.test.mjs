// 비짓서울 새 소식 화면의 순수 함수 검사: 유형 이름, 제목 없을 때 글, 메뉴 목록
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  operatorMenuEntries,
  resolveOperatorView,
} from "../src/features/operator/operatorNavigation.ts";
import {
  toUpdateTitle,
  toUpdateTypeLabel,
} from "../src/features/operator/news/newsLabels.ts";

test("update types are shown with Korean names", () => {
  assert.equal(toUpdateTypeLabel("PUBLISH"), "등록");
  assert.equal(toUpdateTypeLabel("UPDATE"), "수정");
  assert.equal(toUpdateTypeLabel("UNPUBLISH"), "삭제");
});

test("an unknown update type is shown as it came", () => {
  assert.equal(toUpdateTypeLabel("MOVED"), "MOVED");
});

test("a missing title falls back to the content id", () => {
  assert.equal(toUpdateTitle({ cid: "1001", title: null }), "1001");
  assert.equal(toUpdateTitle({ cid: "1001", title: "  " }), "1001");
  assert.equal(toUpdateTitle({ cid: "1001", title: "감꽃당" }), "감꽃당");
});

test("the news menu is not in the always-open menu list", () => {
  assert.ok(operatorMenuEntries.every((entry) => entry.view !== "news"));
});

test("a news link waits on a loading screen until the update answer is known", () => {
  assert.equal(resolveOperatorView("news", "pending"), "newsLoading");
});

test("a news link opens the news screen once updates are available", () => {
  assert.equal(resolveOperatorView("news", "available"), "news");
});

test("a news link falls back to the todo screen when updates are unavailable or failed", () => {
  assert.equal(resolveOperatorView("news", "unavailable"), "todo");
});

test("other screens do not wait for the update answer", () => {
  assert.equal(resolveOperatorView("todo", "pending"), "todo");
  assert.equal(resolveOperatorView("analysis", "pending"), "analysis");
  assert.equal(resolveOperatorView("operations", "available"), "operations");
  assert.equal(resolveOperatorView("settings", "pending"), "settings");
  assert.equal(resolveOperatorView("areas", "available"), "todo");
});
