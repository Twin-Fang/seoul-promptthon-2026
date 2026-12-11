"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { VideoTimelineMessages } from "@/i18n/VideoTimelineMessages";

// 서버가 단계를 보내지 않아 일정 간격으로 넘김 (마지막 단계에서 응답 대기)
const ESTIMATED_STEP_INTERVAL_MILLISECONDS = 20_000;

/** 타임라인 대기: 제목, 안내, 추정 진행 단계 */
export function EstimatedTimelineProgress({
  messages,
}: {
  messages: VideoTimelineMessages;
}) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const lastStepIndex = messages.pendingStepLabels.length - 1;

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setActiveStepIndex((previousIndex) =>
        Math.min(previousIndex + 1, lastStepIndex),
      );
    }, ESTIMATED_STEP_INTERVAL_MILLISECONDS);
    return () => window.clearInterval(timerId);
  }, [lastStepIndex]);

  return (
    <div className="flex flex-col gap-4 rounded-panel bg-surface-muted p-5">
      <div role="status" className="flex flex-col gap-1">
        <p className="text-lg font-bold text-text">{messages.pendingTitle}</p>
        <p className="text-sm text-text-muted">{messages.pendingHint}</p>
      </div>
      <ol className="flex flex-col gap-3">
        {messages.pendingStepLabels.map((stepLabel, stepIndex) => (
          <li
            key={stepLabel}
            aria-current={stepIndex === activeStepIndex ? "step" : undefined}
            className={joinClassNames(
              "flex items-center gap-3 text-sm font-semibold",
              stepIndex > activeStepIndex ? "text-text-muted" : "text-text",
            )}
          >
            <span className="flex size-5 items-center justify-center">
              {stepIndex < activeStepIndex ? (
                <Icon name="check" className="size-4 text-brand" />
              ) : (
                <span
                  className={joinClassNames(
                    "size-2 rounded-full",
                    stepIndex === activeStepIndex
                      ? "animate-pulse-dot bg-accent"
                      : "bg-border-strong",
                  )}
                />
              )}
            </span>
            {stepLabel}
          </li>
        ))}
      </ol>
    </div>
  );
}
