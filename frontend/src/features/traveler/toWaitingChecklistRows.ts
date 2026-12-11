/**
 * 분석 대기 체크리스트: 엔진 단계 S1~S6 + 영상 장면 살피기 7줄, 줄마다 끝남/진행 중/아직 표시
 */
import { PIPELINE_STEP_IDS, type PipelineStepView } from "./pipelineStepViews.ts";
import type { WaitingStage } from "./waitingStages.ts";

export interface WaitingChecklistRow {
  // S1~S6 또는 scenes
  key: string;
  // 시안은 세 모양: 끝난 줄 체크, 진행 중인 줄 회전 링, 아직인 줄 빈 원
  status: "done" | "active" | "pending";
}

export const SCENES_ROW_KEY = "scenes";

// 끝난 것으로 치는 단계 상태 (건너뜀·실패도 더는 기다릴 것이 없음)
const FINISHED_STEP_STATUSES = new Set(["done", "skipped", "failed"]);

/** 끝나지 않은 첫 줄만 진행 중으로 바꿈 (줄은 차례대로 진행되므로 그 줄이 지금 하는 일) */
function markFirstUnfinishedRowActive(
  rows: WaitingChecklistRow[],
): WaitingChecklistRow[] {
  const activeRowIndex = rows.findIndex((row) => row.status !== "done");
  return rows.map((row, rowIndex) =>
    rowIndex === activeRowIndex ? { ...row, status: "active" } : row,
  );
}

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
  return markFirstUnfinishedRowActive([
    ...stepRows,
    { key: SCENES_ROW_KEY, status: isScenesDone ? "done" : "pending" },
  ]);
}
