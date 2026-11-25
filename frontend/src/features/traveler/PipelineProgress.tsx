"use client";

import { useEffect, useState } from "react";
import { Card } from "@/design/components/Card";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

// 단계별 예상 소요 (밀리초): 표시용 추정, 실제 값은 응답의 pipelineSteps
const estimatedSteps: Array<{ stepId: string; durationMilliseconds: number }> =
  [
    { stepId: "S1", durationMilliseconds: 600 },
    { stepId: "S2", durationMilliseconds: 3200 },
    { stepId: "S3", durationMilliseconds: 1500 },
    { stepId: "S4", durationMilliseconds: 2900 },
    { stepId: "S5", durationMilliseconds: 900 },
    { stepId: "S6", durationMilliseconds: 400 },
  ];

interface PipelineProgressProps {
  messages: TravelerMessages;
}

/** 분석 대기 표시: S1~S6 단계를 예상 시간에 맞춰 차례로 강조 */
export function PipelineProgress({ messages }: PipelineProgressProps) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const lastStepIndex = estimatedSteps.length - 1;

  // 예상 시간이 지나면 다음 단계로 (마지막 단계에서 응답 대기)
  useEffect(() => {
    if (activeStepIndex >= lastStepIndex) {
      return;
    }
    const timerId = window.setTimeout(
      () => setActiveStepIndex(activeStepIndex + 1),
      estimatedSteps[activeStepIndex].durationMilliseconds,
    );
    return () => window.clearTimeout(timerId);
  }, [activeStepIndex, lastStepIndex]);

  return (
    <Card className="animate-fade-in">
      <p role="status" className="text-lg font-bold text-text">
        {messages.progressTitle}
      </p>
      <p className="mt-1 text-sm text-text-muted">{messages.progressHint}</p>
      <ol className="mt-6 flex flex-col gap-3">
        {estimatedSteps.map(({ stepId }, stepIndex) => {
          const isDone = stepIndex < activeStepIndex;
          const isActive = stepIndex === activeStepIndex;
          return (
            <li key={stepId} className="flex items-center gap-3">
              <span
                aria-hidden
                className={joinClassNames(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isDone && "bg-success-soft text-success",
                  isActive && "bg-accent text-on-accent animate-progress-pulse",
                  !isDone && !isActive && "bg-surface-muted text-text-subtle",
                )}
              >
                {isDone ? "✓" : stepId}
              </span>
              <span
                className={joinClassNames(
                  "text-sm",
                  isActive ? "font-semibold text-text" : "text-text-muted",
                )}
              >
                {messages.pipelineStepLabelByStepId[stepId] ?? stepId}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
