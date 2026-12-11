import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { PipelineStepViewStatus } from "./pipelineStepViews";

export interface WaitingStep {
  stepKey: string;
  label: string;
  status: PipelineStepViewStatus;
}

/** 상태 표시: 완료 체크, 진행 중 도는 고리, 실패 경고, 대기·건너뜀 빈 원 */
function StepMark({ status }: { status: PipelineStepViewStatus }) {
  if (status === "done") {
    return (
      <span className="flex size-5 items-center justify-center rounded-full bg-brand">
        <Icon name="check" className="size-3.5 text-on-accent" />
      </span>
    );
  }
  if (status === "active") {
    return <span className="size-5 animate-spin rounded-full border-3 border-accent-soft border-t-accent" />;
  }
  if (status === "failed") {
    return <Icon name="warning" className="size-5 text-text-muted" />;
  }
  return <span className="size-5 rounded-full border-2 border-border-strong" />;
}

/** 대기 화면의 단계 목록 (세로): 진행 중인 줄만 강조, 대기 줄은 흐리게 */
export function WaitingStepList({ steps, listLabel }: { steps: WaitingStep[]; listLabel: string }) {
  return (
    <ol
      aria-label={listLabel}
      className="flex w-full flex-col rounded-card bg-surface-muted p-3 text-left"
    >
      {steps.map((step) => (
        <li
          key={step.stepKey}
          data-status={step.status}
          aria-current={step.status === "active" ? "step" : undefined}
          className={joinClassNames(
            "flex items-center gap-3 rounded-field px-4 py-1.5 text-sm transition-colors duration-(--seoulit-duration-base)",
            step.status === "active" && "bg-surface font-bold text-text shadow-float",
            step.status === "done" && "font-medium text-text",
            step.status !== "active" && step.status !== "done" && "text-text-muted opacity-60",
          )}
        >
          <span aria-hidden className="flex shrink-0">
            <StepMark status={step.status} />
          </span>
          {step.label}
        </li>
      ))}
    </ol>
  );
}
