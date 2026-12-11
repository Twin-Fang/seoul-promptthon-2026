/**
 * 분석 대기 화면의 단계: 글 분석 S1~S6 을 "영상 살펴보기·장소 확인하기·숨은 장소 찾기" 세 단계로 묶음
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
