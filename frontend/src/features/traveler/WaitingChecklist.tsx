import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { WaitingChecklistRow } from "./toWaitingChecklistRows";

interface WaitingChecklistProps {
  rows: WaitingChecklistRow[];
  labelByRowKey: Record<string, string>;
  checklistLabel: string;
}

/** 분석 단계 체크리스트(시안 236:978, 254:6088): 끝난 줄 분홍 원 + 체크, 진행 중인 줄 회전 링 + 진한 글자, 아직인 줄 빈 원 + 연한 글자 */
export function WaitingChecklist({ rows, labelByRowKey, checklistLabel }: WaitingChecklistProps) {
  return (
    <ol
      aria-label={checklistLabel}
      className="flex flex-col gap-3 rounded-tile bg-surface-muted p-8 sm:p-15 lg:pr-10"
    >
      {rows.map((row) => {
        const isDone = row.status === "done";
        const isActive = row.status === "active";
        return (
          <li
            key={row.key}
            aria-current={isActive ? "step" : undefined}
            className="flex items-center gap-3"
          >
            <span
              aria-hidden
              className={joinClassNames(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                isDone && "border-brand bg-brand text-on-photo",
                // 진행 중: 회색 바탕 링 위를 분홍 호가 도는 모양
                isActive && "animate-spin-ring border-border-strong border-t-brand",
                row.status === "pending" && "border-border-strong",
              )}
            >
              {isDone && <Icon name="check" strokeWidth={3} className="size-5" />}
            </span>
            <span
              className={joinClassNames(
                "text-base break-keep",
                isDone || isActive ? "font-semibold text-text" : "font-medium text-text/30",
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
