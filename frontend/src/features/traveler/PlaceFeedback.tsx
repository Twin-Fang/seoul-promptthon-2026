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
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-base font-semibold text-text-muted">{resultMessages.feedbackQuestion}</span>
      {[true, false].map((isCorrect) => (
        <button
          key={String(isCorrect)}
          type="button"
          aria-pressed={answer === isCorrect}
          disabled={answer !== null}
          onClick={() => send(isCorrect)}
          className={joinClassNames(
            "cursor-pointer rounded-button border-2 px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-default",
            answer === isCorrect
              ? "border-brand text-selected-text"
              : "border-border text-text-muted enabled:hover:border-border-strong",
          )}
        >
          {isCorrect ? resultMessages.feedbackYes : resultMessages.feedbackNo}
        </button>
      ))}
      <span role="status" className="text-sm text-text-muted">
        {hasFailed ? resultMessages.feedbackFailed : answer !== null && resultMessages.feedbackThanks}
      </span>
    </div>
  );
}
