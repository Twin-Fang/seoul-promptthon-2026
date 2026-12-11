// 분석 대기 화면의 단계·진행 막대: 글 분석 S1~S6 을 세 단계(보기·확인·장면)로 묶음
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyStepEvent,
  createInitialStepViews,
  toEstimatedStepViews,
  toFinishingStepViews,
} from "../src/features/traveler/pipelineStepViews.ts";
import { toWaitingStages } from "../src/features/traveler/waitingStages.ts";

const completeSteps = (stepIds) =>
  stepIds.reduce(
    (views, step) => applyStepEvent(views, { step, status: "COMPLETED" }),
    createInitialStepViews(),
  );
const toStatuses = (stages) => stages.map((stage) => stage.status);
const runningInput = {
  isTextAnalysisRunning: true,
  hasSceneStage: true,
  isReadingScenes: false,
};

test("글 분석 시작 직후", () => {
  const stages = toWaitingStages({
    ...runningInput,
    stepViews: createInitialStepViews(),
  });
  assert.deepEqual(toStatuses(stages), ["active", "pending", "pending"]);
  assert.deepEqual(
    stages.map((stage) => stage.key),
    ["reading", "checking", "scenes"],
  );
});

test("S1·S2 가 끝나면 확인 단계", () => {
  const stages = toWaitingStages({
    ...runningInput,
    stepViews: completeSteps(["S1", "S2"]),
  });
  assert.deepEqual(toStatuses(stages), ["done", "active", "pending"]);
});

test("S6 까지 끝났어도 최종 응답 전이면 확인 단계가 진행 중", () => {
  const stepViews = completeSteps(["S1", "S2", "S3", "S4", "S5", "S6"]);
  assert.deepEqual(
    toStatuses(toWaitingStages({ ...runningInput, stepViews })),
    ["done", "active", "pending"],
  );
  const captionOnlyStages = toWaitingStages({
    ...runningInput,
    stepViews,
    hasSceneStage: false,
  });
  assert.deepEqual(toStatuses(captionOnlyStages), ["done", "active"]);
});

test("글 분석이 끝나면 장면 단계", () => {
  const stages = toWaitingStages({
    stepViews: completeSteps(["S1", "S2", "S3", "S4", "S5", "S6"]),
    isTextAnalysisRunning: false,
    hasSceneStage: true,
    isReadingScenes: true,
  });
  assert.deepEqual(toStatuses(stages), ["done", "done", "active"]);
});

test("장면 읽기 끝", () => {
  const stages = toWaitingStages({
    stepViews: createInitialStepViews(),
    isTextAnalysisRunning: false,
    hasSceneStage: true,
    isReadingScenes: false,
  });
  assert.deepEqual(toStatuses(stages), ["done", "done", "done"]);
});

test("캡션만 입력", () => {
  const stages = toWaitingStages({
    stepViews: createInitialStepViews(),
    isTextAnalysisRunning: false,
    hasSceneStage: false,
    isReadingScenes: false,
  });
  assert.equal(stages.length, 2);
  assert.deepEqual(toStatuses(stages), ["done", "done"]);
});

test("일반 호출로 넘어간 경우", () => {
  const estimatedViews = toEstimatedStepViews(0);
  const finishingViews = toFinishingStepViews(completeSteps(["S1", "S2"]));
  for (const stepViews of [estimatedViews, finishingViews]) {
    const stages = toWaitingStages({ ...runningInput, stepViews });
    assert.ok(
      stages[0].status === "active" || stages[1].status === "active",
    );
  }
});
