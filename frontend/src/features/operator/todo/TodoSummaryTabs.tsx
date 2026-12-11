import { formatCount } from "@/core/seoulitFormatters";
import { joinClassNames } from "@/design/joinClassNames";
import type { TodoListKind } from "./todoFilter";
import { todoListHintByKind, todoListLabelByKind } from "./todoLabels";

interface TodoSummaryTabsProps {
  kinds: readonly TodoListKind[];
  countByKind: Record<TodoListKind, number>;
  selectedKind: TodoListKind;
  onKindSelected: (kind: TodoListKind) => void;
}

/** 할 일 목록 4개의 건수 요약 줄: 누르면 그 목록으로 바뀜 (고른 목록은 건수가 주홍, 위에 굵은 선) */
export function TodoSummaryTabs({
  kinds,
  countByKind,
  selectedKind,
  onKindSelected,
}: TodoSummaryTabsProps) {
  return (
    <nav
      aria-label="할 일 종류"
      className="grid grid-cols-2 gap-x-4 gap-y-2 lg:grid-cols-4"
    >
      {kinds.map((kind) => {
        const isSelected = kind === selectedKind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onKindSelected(kind)}
            className={joinClassNames(
              "flex flex-col items-start gap-0.5 border-t-2 px-1 pt-3 pb-3 text-left transition-colors duration-(--seoulit-duration-fast)",
              isSelected
                ? "border-accent bg-surface-muted"
                : "border-text hover:bg-surface-muted",
            )}
          >
            <span
              className={joinClassNames(
                "text-sm font-semibold",
                isSelected ? "text-text" : "text-text-muted",
              )}
            >
              {todoListLabelByKind[kind]}
            </span>
            <span
              className={joinClassNames(
                "font-display text-title font-semibold tabular-nums",
                isSelected ? "text-accent-text" : "text-text",
              )}
            >
              {formatCount(countByKind[kind])}
              <small className="ml-1 text-sm font-semibold text-text-muted">
                건
              </small>
            </span>
            <span className="text-xs text-text-muted">
              {todoListHintByKind[kind]}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
