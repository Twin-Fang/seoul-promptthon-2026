import { joinClassNames } from "../joinClassNames";
import { Icon } from "./Icon";

// pending 대기, active 진행 중, done 끝남, failed 실패
export type StepperStepStatus = "pending" | "active" | "done" | "failed";

export interface StepperStep {
  stepKey: string;
  // 원 안 글자 (S1 등)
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

const circleClassNameByStatus: Record<StepperStepStatus, string> = {
  pending: "bg-surface-muted text-text-muted",
  active: "bg-accent text-on-accent",
  done: "bg-inverse text-on-inverse",
  failed: "bg-badge-red text-on-badge-red",
};

/** 단계 표시: 가로(넓은 화면)·세로(좁은 화면), 끝난 단계까지 진행 선이 채워짐 */
export function Stepper({ steps, stepperLabel }: StepperProps) {
  return (
    <ol
      aria-label={stepperLabel}
      className="grid grid-cols-1 gap-x-3 gap-y-4 lg:grid-flow-col lg:auto-cols-fr"
    >
      {steps.map((step) => {
        const isReached = step.status !== "pending";
        return (
          <li
            key={step.stepKey}
            aria-current={step.status === "active" ? "step" : undefined}
            className="flex min-w-0 gap-3 lg:flex-col lg:gap-3"
          >
            <div className="flex items-center gap-3 lg:w-full">
              <span
                className={joinClassNames(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  "transition-[background-color,color,transform] duration-(--seoulit-duration-base) ease-spring",
                  circleClassNameByStatus[step.status],
                  step.status === "active" && "scale-110",
                )}
              >
                {step.status === "done" ? (
                  <Icon name="check" className="size-4" />
                ) : (
                  step.badgeText
                )}
              </span>
              {/* 진행 선: 끝나면 가득, 진행 중이면 절반 */}
              <span
                aria-hidden
                className="hidden h-1 flex-1 overflow-hidden rounded-full bg-surface-muted lg:block"
              >
                <span
                  className={joinClassNames(
                    "block h-full origin-left rounded-full bg-accent transition-transform duration-(--seoulit-duration-slow) ease-spring",
                    step.status === "done" && "scale-x-100",
                    step.status === "active" && "scale-x-50 animate-pulse-dot",
                    (step.status === "pending" || step.status === "failed") &&
                      "scale-x-0",
                  )}
                />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={joinClassNames(
                  "text-sm font-semibold transition-colors duration-(--seoulit-duration-base)",
                  isReached ? "text-text" : "text-text-muted",
                )}
              >
                {step.label}
              </p>
              {step.metaText && (
                <p className="mt-0.5 animate-fade text-xs text-text-muted tabular-nums">
                  {step.metaText}
                </p>
              )}
              {step.detailText && (
                <p className="mt-1 line-clamp-3 animate-fade text-xs break-words text-text">
                  {step.detailText}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
