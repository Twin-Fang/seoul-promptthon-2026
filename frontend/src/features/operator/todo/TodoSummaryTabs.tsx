import { formatCount } from "@/core/seoulitFormatters";
import { joinClassNames } from "@/design/joinClassNames";
import type { TodoListKind } from "./todoFilter";
import { todoListHintByKind, todoListLabelByKind } from "./todoLabels";

interface TodoSummaryTabsProps {
  kinds: readonly TodoListKind[];
  countByKind: Record<TodoListKind, number>;
  selectedKind: TodoListKind;
  // 상세 패널이 열려 폭이 좁으면 한 줄 설명을 숨김
  isCompact: boolean;
  onKindSelected: (kind: TodoListKind) => void;
}

/** 할 일 목록 4개의 건수 요약: 테두리 판 하나를 세로 선으로 나눈 칸 (고른 칸은 옅은 면, 아래 주홍 띠, 주홍 건수) */
export function TodoSummaryTabs({
  kinds,
  countByKind,
  selectedKind,
  isCompact,
  onKindSelected,
}: TodoSummaryTabsProps) {
  return (
    <nav
      aria-label="할 일 종류"
      className="grid grid-cols-2 overflow-hidden rounded-button border border-border lg:grid-cols-4"
    >
      {kinds.map((kind, kindIndex) => {
        const isSelected = kind === selectedKind;
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onKindSelected(kind)}
            className={joinClassNames(
              "relative flex flex-col items-start px-4.5 pt-3.5 pb-4 text-left transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted focus-visible:-outline-offset-2",
              kindIndex > 0 && "border-border lg:border-l",
              kindIndex % 2 === 1 && "border-l",
              kindIndex >= 2 && "border-t lg:border-t-0",
              isSelected &&
                "bg-surface-muted after:absolute after:inset-x-0 after:bottom-0 after:h-0.75 after:bg-accent",
            )}
          >
            <span
              className={joinClassNames(
                "text-[0.8125rem] font-bold",
                isSelected ? "text-text" : "text-text-muted",
              )}
            >
              {todoListLabelByKind[kind]}
            </span>
            <span
              className={joinClassNames(
                "text-[2.25rem] leading-tight font-black tracking-tight tabular-nums",
                isSelected ? "text-accent" : "text-text",
              )}
            >
              {formatCount(countByKind[kind])}
              <small className="ml-0.75 text-sm font-semibold tracking-normal text-text-muted">
                건
              </small>
            </span>
            {!isCompact && (
              <span className="text-xs text-text-muted">
                {todoListHintByKind[kind]}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
