// 분석 대기 체크리스트 7줄: S1~S6 단계 상태 + 장면 줄
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyStepEvent,
  createInitialStepViews,
} from "../src/features/traveler/pipelineStepViews.ts";
import { toWaitingChecklistRows } from "../src/features/traveler/toWaitingChecklistRows.ts";

const toStatuses = (rows) => rows.map((row) => row.status);
const stagesOf = (readingStatus, checkingStatus, scenesStatus) => [
  { key: "reading", status: readingStatus },
  { key: "checking", status: checkingStatus },
  ...(scenesStatus ? [{ key: "scenes", status: scenesStatus }] : []),
];

test("7줄: S1~S6 + 장면", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("active", "pending", "pending"),
  );
  assert.deepEqual(
    rows.map((row) => row.key),
    ["S1", "S2", "S3", "S4", "S5", "S6", "scenes"],
  );
  assert.ok(toStatuses(rows).every((status) => status === "pending"));
});

test("끝난 단계만 체크", () => {
  const stepViews = ["S1", "S2"].reduce(
    (views, step) => applyStepEvent(views, { step, status: "COMPLETED" }),
    createInitialStepViews(),
  );
  const rows = toWaitingChecklistRows(stepViews, stagesOf("done", "active", "pending"));
  assert.deepEqual(toStatuses(rows), [
    "done", "done", "pending", "pending", "pending", "pending", "pending",
  ]);
});

test("글 분석이 끝나면 S1~S6 모두 체크, 장면은 장면 단계를 따름", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("done", "done", "active"),
  );
  assert.deepEqual(toStatuses(rows).slice(0, 6), Array(6).fill("done"));
  assert.equal(rows[6].status, "pending");
});

test("캡션만 입력: 장면 단계 없이 글 분석과 함께 모두 체크", () => {
  const rows = toWaitingChecklistRows(
    createInitialStepViews(),
    stagesOf("done", "done"),
  );
  assert.ok(toStatuses(rows).every((status) => status === "done"));
});
