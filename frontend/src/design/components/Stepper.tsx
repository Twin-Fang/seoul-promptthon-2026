import { joinClassNames } from "../joinClassNames";
import { Icon } from "./Icon";

// pending 대기, active 진행 중, done 끝남, failed 실패, skipped 실행하지 않음
export type StepperStepStatus =
  | "pending"
  | "active"
  | "done"
  | "failed"
  | "skipped";

export interface StepperStep {
  stepKey: string;
  // 칸 머리 글자 (S1 등)
  badgeText: string;
  label: string;
  status: StepperStepStatus;
  // 시간·건수·토큰 한 줄
  metaText?: string;
  // 단계가 낸 짧은 요약
  detailText?: string;
}

interface StepperProps {
  steps: StepperStep[];
  stepperLabel: string;
}

// 칸 위 채움 띠: 끝나면 가득, 진행 중이면 절반(깜빡임), 그 밖은 비움
const fillClassNameByStatus: Record<StepperStepStatus, string> = {
  pending: "scale-x-0",
  active: "scale-x-50 animate-pulse-dot",
  done: "scale-x-100",
  failed: "scale-x-0",
  skipped: "scale-x-0",
};

/** 단계 표시(탑승권 띠): 잉크 테두리 한 장을 절취선으로 나눈 칸, 끝난 칸까지 위 띠가 주홍으로 채워짐 */
export function Stepper({ steps, stepperLabel }: StepperProps) {
  return (
    <ol
      aria-label={stepperLabel}
      className="grid grid-cols-1 rounded-sm border border-text bg-surface lg:grid-flow-col lg:auto-cols-fr"
    >
      {steps.map((step) => {
        const isReached = step.status !== "pending" && step.status !== "skipped";
        return (
          <li
            key={step.stepKey}
            aria-current={step.status === "active" ? "step" : undefined}
            className="relative min-w-0 border-dashed border-border-strong px-4 pt-4 pb-3.5 not-first:border-t lg:not-first:border-t-0 lg:not-first:border-l"
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-surface-muted"
            >
              <span
                className={joinClassNames(
                  "block h-full origin-left bg-accent transition-transform duration-(--seoulit-duration-slow) ease-spring",
                  fillClassNameByStatus[step.status],
                )}
              />
            </span>
            <p className="flex items-center justify-between gap-2">
              <span
                className={joinClassNames(
                  "font-mono text-xs font-bold tracking-caps transition-colors duration-(--seoulit-duration-base)",
                  isReached ? "text-accent-text" : "text-text-muted",
                )}
              >
                {step.badgeText}
              </span>
              {step.status === "done" && (
                <Icon name="check" className="size-4 animate-fade text-verified" />
              )}
              {step.status === "failed" && (
                <Icon name="close" className="size-4 animate-fade text-accent-text" />
              )}
              {step.status === "active" && (
                <span className="size-2 animate-pulse-dot rounded-full bg-accent" />
              )}
            </p>
            <p
              className={joinClassNames(
                "mt-1.5 text-sm font-semibold transition-colors duration-(--seoulit-duration-base)",
                isReached ? "text-text" : "text-text-muted",
              )}
            >
              {step.label}
            </p>
            {step.metaText && (
              <p className="mt-1 animate-fade font-mono text-xs tracking-normal text-text-muted tabular-nums">
                {step.metaText}
              </p>
            )}
            {step.detailText && (
              <p className="mt-1 animate-fade text-xs break-words text-text">
                {step.detailText}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
