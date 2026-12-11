/**
 * 분석 대기 화면의 단계·진행 막대: 글 분석 S1~S6 을 "영상 살펴보기·장소 확인하기·숨은 장소 찾기" 세 단계로 묶음
 */
import type { PipelineStepView } from "./pipelineStepViews";

export type WaitingStageKey = "reading" | "checking" | "scenes";
export type WaitingStageStatus = "pending" | "active" | "done";

export interface WaitingStage {
  key: WaitingStageKey;
  status: WaitingStageStatus;
}

interface WaitingStagesInput {
  stepViews: PipelineStepView[];
  // 글 분석 호출이 아직 끝나지 않음 (S1~S6 이 모두 끝나도 최종 응답 전이면 참)
  isTextAnalysisRunning: boolean;
  hasSceneStage: boolean;
  isReadingScenes: boolean;
}

// 진행 중인 단계가 끝 값에 가까워지는 속도 (초), 응답 전에는 끝 값의 90% 까지만
const PROGRESS_TIME_CONSTANT_SECONDS = 8;
const ACTIVE_STAGE_MAXIMUM_SHARE = 0.9;
const STAGE_END_VALUES_BY_COUNT: Record<number, number[]> = {
  2: [0.5, 1],
  3: [0.25, 0.5, 1],
};

const READING_STEP_IDS = ["S1", "S2"];

function isStepFinished(stepViews: PipelineStepView[], stepId: string): boolean {
  const status = stepViews.find((view) => view.stepId === stepId)?.status;
  return status === "done" || status === "skipped" || status === "failed";
}

/** 단계 목록: 글 분석이 끝나기 전에는 확인 단계가 끝나지 않음 (최종 응답이 와야 끝) */
export function toWaitingStages(input: WaitingStagesInput): WaitingStage[] {
  const { stepViews, isTextAnalysisRunning, hasSceneStage, isReadingScenes } =
    input;
  const isReadingDone =
    !isTextAnalysisRunning ||
    READING_STEP_IDS.every((stepId) => isStepFinished(stepViews, stepId));
  const readingStatus: WaitingStageStatus = isReadingDone ? "done" : "active";
  const checkingStatus: WaitingStageStatus = !isTextAnalysisRunning
    ? "done"
    : isReadingDone
      ? "active"
      : "pending";
  const stages: WaitingStage[] = [
    { key: "reading", status: readingStatus },
    { key: "checking", status: checkingStatus },
  ];
  if (!hasSceneStage) {
    return stages;
  }
  const scenesStatus: WaitingStageStatus = isReadingScenes
    ? "active"
    : !isTextAnalysisRunning
      ? "done"
      : "pending";
  return [...stages, { key: "scenes", status: scenesStatus }];
}

/** 진행 막대 값 (0~1): 끝난 단계는 끝 값, 진행 중인 단계는 응답 전까지 끝 값에 서서히 다가감 */
export function toWaitingProgress(
  stages: WaitingStage[],
  activeSeconds: number,
): number {
  const stageEndValues = STAGE_END_VALUES_BY_COUNT[stages.length];
  const firstUnfinishedIndex = stages.findIndex(
    (stage) => stage.status !== "done",
  );
  if (stageEndValues === undefined || firstUnfinishedIndex === -1) {
    return 1;
  }
  const startValue =
    firstUnfinishedIndex === 0 ? 0 : stageEndValues[firstUnfinishedIndex - 1];
  if (stages[firstUnfinishedIndex].status !== "active") {
    return startValue;
  }
  const endValue = stageEndValues[firstUnfinishedIndex];
  const approachShare =
    ACTIVE_STAGE_MAXIMUM_SHARE *
    (1 - Math.exp(-Math.max(0, activeSeconds) / PROGRESS_TIME_CONSTANT_SECONDS));
  return startValue + (endValue - startValue) * approachShare;
}

/** 지금 진행 중인 단계 (모두 끝났으면 "done", 진행 중인 것이 없으면 첫 단계) */
export function toActiveStageKey(
  stages: WaitingStage[],
): WaitingStageKey | "done" {
  const activeStage = stages.find((stage) => stage.status === "active");
  if (activeStage !== undefined) {
    return activeStage.key;
  }
  return stages.every((stage) => stage.status === "done")
    ? "done"
    : stages[0].key;
}
