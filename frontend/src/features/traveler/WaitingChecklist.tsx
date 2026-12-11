import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { WaitingChecklistRow } from "./toWaitingChecklistRows";

interface WaitingChecklistProps {
  rows: WaitingChecklistRow[];
  labelByRowKey: Record<string, string>;
  checklistLabel: string;
}

/** 분석 단계 체크리스트(시안 236:978): 끝난 줄은 분홍 원 + 체크 + 진한 글자, 아직인 줄은 빈 원 + 연한 글자 */
export function WaitingChecklist({ rows, labelByRowKey, checklistLabel }: WaitingChecklistProps) {
  return (
    <ol
      aria-label={checklistLabel}
      className="flex flex-col gap-3 rounded-tile bg-surface-muted p-8 sm:p-15 lg:pr-10"
    >
      {rows.map((row) => {
        const isDone = row.status === "done";
        return (
          <li key={row.key} className="flex items-center gap-3">
            <span
              aria-hidden
              className={joinClassNames(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                isDone ? "border-brand bg-brand text-on-photo" : "border-border-strong",
              )}
            >
              {isDone && <Icon name="check" strokeWidth={3} className="size-5" />}
            </span>
            <span
              className={joinClassNames(
                "text-base break-keep",
                isDone ? "font-semibold text-text" : "font-medium text-text/30",
              )}
            >
              {labelByRowKey[row.key]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
