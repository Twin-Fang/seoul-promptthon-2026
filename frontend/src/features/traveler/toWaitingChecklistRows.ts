/**
 * 분석 대기 체크리스트: 엔진 단계 S1~S6 + 영상 장면 살피기 7줄, 줄마다 끝남/아직만 표시
 */
import { PIPELINE_STEP_IDS, type PipelineStepView } from "./pipelineStepViews.ts";
import type { WaitingStage } from "./waitingStages.ts";

export interface WaitingChecklistRow {
  // S1~S6 또는 scenes
  key: string;
  // 시안은 두 모양뿐: 끝난 줄 체크, 아직인 줄 빈 원
  status: "done" | "pending";
}

export const SCENES_ROW_KEY = "scenes";

// 끝난 것으로 치는 단계 상태 (건너뜀·실패도 더는 기다릴 것이 없음)
const FINISHED_STEP_STATUSES = new Set(["done", "skipped", "failed"]);

/** 체크리스트 7줄: 글 분석이 끝났으면 S1~S6 모두 끝남, 아니면 단계별 상태 / 마지막 줄은 장면 단계(없으면 글 분석 끝남과 함께) */
export function toWaitingChecklistRows(
  stepViews: PipelineStepView[],
  stages: WaitingStage[],
): WaitingChecklistRow[] {
  const isTextAnalysisDone =
    stages.find((stage) => stage.key === "checking")?.status === "done";
  const stepRows = PIPELINE_STEP_IDS.map((stepId): WaitingChecklistRow => {
    const stepStatus = stepViews.find((view) => view.stepId === stepId)?.status;
    const isFinished =
      isTextAnalysisDone ||
      (stepStatus !== undefined && FINISHED_STEP_STATUSES.has(stepStatus));
    return { key: stepId, status: isFinished ? "done" : "pending" };
  });
  const scenesStage = stages.find((stage) => stage.key === "scenes");
  const isScenesDone = scenesStage
    ? scenesStage.status === "done"
    : isTextAnalysisDone;
  return [
    ...stepRows,
    { key: SCENES_ROW_KEY, status: isScenesDone ? "done" : "pending" },
  ];
}
