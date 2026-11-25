/**
 * 단계 표시 상태: S1~S6 의 화면용 상태를 스트림 이벤트·최종 응답에서 만듦 (계산 규칙 없음, 받은 값만 옮김)
 */
import type {
  PipelineStep,
  PipelineStepDetailFacts,
  PipelineStepEvent,
} from "@/api/seoulitApiTypes";

// pending 대기, active 진행 중, done 끝남, failed 실패, skipped 실행하지 않음(앞 단계에서 장소가 없었음 등)
export type PipelineStepViewStatus =
  | "pending"
  | "active"
  | "done"
  | "failed"
  | "skipped";

export interface PipelineStepView {
  stepId: string;
  status: PipelineStepViewStatus;
  // 서버가 준 영어 이름 (화면 언어 이름이 없을 때만 사용)
  serverLabel: string | null;
  durationMilliseconds: number | null;
  resultCount: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  detail: string | null;
  // 화면 언어 문장으로 만들 값 (없으면 detail 을 그대로 표시)
  detailFacts: PipelineStepDetailFacts | null;
}

// 엔진 단계 6개 (DEV-SPEC 5절)
export const PIPELINE_STEP_IDS = ["S1", "S2", "S3", "S4", "S5", "S6"];

function createPendingStepView(stepId: string): PipelineStepView {
  return {
    stepId,
    status: "pending",
    serverLabel: null,
    durationMilliseconds: null,
    resultCount: null,
    inputTokens: null,
    outputTokens: null,
    detail: null,
    detailFacts: null,
  };
}

/** 시작 상태: 6단계 모두 대기 */
export function createInitialStepViews(): PipelineStepView[] {
  return PIPELINE_STEP_IDS.map(createPendingStepView);
}

const viewStatusByEventStatus: Record<string, PipelineStepViewStatus> = {
  STARTED: "active",
  COMPLETED: "done",
  FAILED: "failed",
};

/** 스트림 이벤트 1건 반영 (모르는 단계는 끝에 추가, 모르는 상태는 무시) */
export function applyStepEvent(
  stepViews: PipelineStepView[],
  stepEvent: PipelineStepEvent,
): PipelineStepView[] {
  const nextStatus = viewStatusByEventStatus[stepEvent.status];
  if (nextStatus === undefined) {
    return stepViews;
  }
  const hasStep = stepViews.some((view) => view.stepId === stepEvent.step);
  const baseViews = hasStep
    ? stepViews
    : [...stepViews, createPendingStepView(stepEvent.step)];
  return baseViews.map((view) =>
    view.stepId !== stepEvent.step
      ? view
      : {
          ...view,
          status: nextStatus,
          serverLabel: stepEvent.label ?? view.serverLabel,
          durationMilliseconds:
            stepEvent.durationMilliseconds ?? view.durationMilliseconds,
          resultCount: stepEvent.resultCount ?? view.resultCount,
          inputTokens: stepEvent.inputTokens ?? view.inputTokens,
          outputTokens: stepEvent.outputTokens ?? view.outputTokens,
          detail: stepEvent.detail ?? view.detail,
          detailFacts: stepEvent.detailFacts ?? view.detailFacts,
        },
  );
}

// 실행하지 않은 단계: 서버가 0으로 채운 행 (호출·시간·요약 모두 없음)
function isStepNotRun(pipelineStep: PipelineStep): boolean {
  return (
    pipelineStep.isSuccess &&
    pipelineStep.callCount === 0 &&
    pipelineStep.durationMilliseconds === 0 &&
    !pipelineStep.detail &&
    !pipelineStep.detailFacts
  );
}

/** 최종 응답의 pipelineSteps > 단계 표시 (스트림에서 받은 detail 은 유지, 실행하지 않은 단계는 건너뜀으로) */
export function toStepViewsFromPipelineSteps(
  pipelineSteps: PipelineStep[],
  previousStepViews: PipelineStepView[] = [],
): PipelineStepView[] {
  return pipelineSteps.map((pipelineStep) => {
    const previousView = previousStepViews.find(
      (view) => view.stepId === pipelineStep.step,
    );
    const isSkipped = isStepNotRun(pipelineStep) && !previousView?.detail;
    return {
      stepId: pipelineStep.step,
      status: isSkipped ? "skipped" : pipelineStep.isSuccess ? "done" : "failed",
      serverLabel: pipelineStep.label,
      durationMilliseconds: isSkipped ? null : pipelineStep.durationMilliseconds,
      resultCount: isSkipped ? null : pipelineStep.resultCount,
      inputTokens: pipelineStep.inputTokens,
      outputTokens: pipelineStep.outputTokens,
      detail: pipelineStep.detail ?? previousView?.detail ?? null,
      detailFacts: pipelineStep.detailFacts ?? previousView?.detailFacts ?? null,
    };
  });
}

/** 마무리 상태: 끝난 단계는 두고, 그다음 단계 하나만 진행 중으로 (스트림이 끊겨 일반 호출로 넘어갈 때) */
export function toFinishingStepViews(
  stepViews: PipelineStepView[],
): PipelineStepView[] {
  const firstUnfinishedIndex = stepViews.findIndex(
    (view) => view.status !== "done",
  );
  return stepViews.map((view, viewIndex) =>
    view.status === "done"
      ? view
      : {
          ...view,
          status: viewIndex === firstUnfinishedIndex ? "active" : "pending",
        },
  );
}

/** 예상 진행: activeStepIndex 앞은 끝남, 그 단계는 진행 중 (스트림이 없을 때의 추정 표시) */
export function toEstimatedStepViews(
  activeStepIndex: number,
): PipelineStepView[] {
  return PIPELINE_STEP_IDS.map((stepId, stepIndex) => ({
    ...createPendingStepView(stepId),
    status:
      stepIndex < activeStepIndex
        ? "done"
        : stepIndex === activeStepIndex
          ? "active"
          : "pending",
  }));
}
