"use client";

import { useState } from "react";
import { submitPlaceFeedback } from "@/api/seoulitApiClient";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface PlaceFeedbackProps {
  shareId: string;
  placeMentionId: number;
  messages: TravelerMessages;
}

/** "이 결과가 맞나요?" 맞아요 | 달라요 (한 번 보내면 고정, 실패하면 다시 누를 수 있음) */
export function PlaceFeedback({ shareId, placeMentionId, messages }: PlaceFeedbackProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const send = (isCorrect: boolean) => {
    setAnswer(isCorrect);
    setHasFailed(false);
    submitPlaceFeedback(shareId, placeMentionId, isCorrect).catch(() => {
      setAnswer(null);
      setHasFailed(true);
    });
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-lg leading-none font-semibold tracking-heading text-text-subtitle">{resultMessages.feedbackQuestion}</span>
      <div className="flex gap-2">
      {[true, false].map((isCorrect) => (
        <button
          key={String(isCorrect)}
          type="button"
          aria-pressed={answer === isCorrect}
          disabled={answer !== null}
          onClick={() => send(isCorrect)}
          className={joinClassNames(
            // 시안 폭: 맞아요 92, 달라요 90
            isCorrect ? "min-w-23" : "min-w-22.5",
            "h-14 cursor-pointer rounded-field px-6 text-base font-medium tracking-heading transition-colors disabled:cursor-default",
            answer === isCorrect
              ? "border-2 border-brand bg-brand/5 text-selected-text"
              : "border border-border bg-surface text-text/40 enabled:hover:border-border-strong",
          )}
        >
          {isCorrect ? resultMessages.feedbackYes : resultMessages.feedbackNo}
        </button>
      ))}
      </div>
      <span role="status" className="text-sm text-text-muted">
        {hasFailed ? resultMessages.feedbackFailed : answer !== null && resultMessages.feedbackThanks}
      </span>
    </div>
  );
}
