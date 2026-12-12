"use client";

import { useState } from "react";
import { resolveOperatorTodo } from "@/api/seoulitOperatorApiClient";
import type { TodoItem, TodoResolutionType } from "@/api/seoulitOperatorApiTypes";
import { toSeoulitApiError } from "@/api/SeoulitApiError";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TextArea } from "@/design/components/TextArea";
import { joinClassNames } from "@/design/joinClassNames";
import { toDashboardErrorText } from "../../dashboard/dashboardLabels";
import type { TodoListKind } from "./todoFilter";
import {
  MAXIMUM_TODO_RESOLUTION_REASON_LENGTH,
  todoResolutionHintByType,
  todoResolutionLabelByType,
  todoResolutionTypes,
} from "./todoResolutionLabels";

interface TodoResolveFormProps {
  item: TodoItem;
  kind: TodoListKind;
  // 처리가 끝나면 목록을 다시 불러오고 서랍을 닫음
  onResolved: () => void;
}

/** 서랍 아래 처리 구역: 종류(완료·오탐·예외) 고르기 + 사유 입력(필수) + 처리 단추 */
export function TodoResolveForm({ item, kind, onResolved }: TodoResolveFormProps) {
  const [resolutionType, setResolutionType] = useState<TodoResolutionType>("done");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const canSubmit = reason.trim().length > 0 && !isSubmitting;

  const submitResolution = async () => {
    setIsSubmitting(true);
    setErrorText(null);
    try {
      await resolveOperatorTodo({
        placeKey: item.placeKey,
        displayName: item.displayName,
        listKind: kind,
        resolutionType,
        reason: reason.trim(),
      });
      onResolved();
    } catch (caughtError) {
      setErrorText(toDashboardErrorText(toSeoulitApiError(caughtError)));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      aria-label="할 일 처리"
      className="flex flex-col gap-3 border-t border-border bg-surface px-5.5 py-4"
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault();
        if (canSubmit) void submitResolution();
      }}
    >
      <div role="radiogroup" aria-label="처리 종류" className="flex gap-2">
        {todoResolutionTypes.map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={type === resolutionType}
            onClick={() => setResolutionType(type)}
            className={joinClassNames(
              "h-9 flex-1 rounded-full border text-sm font-bold transition-colors duration-(--seoulit-duration-fast)",
              type === resolutionType
                ? "border-inverse bg-inverse text-on-inverse"
                : "border-border bg-surface text-text hover:border-text",
            )}
          >
            {todoResolutionLabelByType[type]}
          </button>
        ))}
      </div>
      <p className="text-xs text-text-muted">{todoResolutionHintByType[resolutionType]}</p>
      <TextArea
        id="todo-resolution-reason"
        label="사유"
        rows={2}
        maxLength={MAXIMUM_TODO_RESOLUTION_REASON_LENGTH}
        value={reason}
        onChange={(changeEvent) => setReason(changeEvent.target.value)}
      />
      {errorText !== null && <InlineStatus tone="warning">{errorText}</InlineStatus>}
      <Button type="submit" disabled={!canSubmit} isLoading={isSubmitting}>
        처리하기
      </Button>
    </form>
  );
}
