import type { PriorityTodo } from "./trendSummary";
import type { TodoListKind } from "../todo/todoFilter";
import { todoListShortLabelByKind } from "../todo/todoLabels";
import { Icon } from "@/design/components/Icon";
import { ChartPanel } from "../ChartPanel";
import { formatCount } from "@/core/seoulitFormatters";

interface PriorityTodoListProps {
  priorityTodos: PriorityTodo[];
  // 항목을 누르면 할 일 화면에서 그 항목을 엶
  onTodoSelected: (kind: TodoListKind, placeKey: string) => void;
  onAllTodosRequested: () => void;
}

/** 먼저 할 일 5곳: 장소 이름, 왜 해야 하는지, 종류 (누르면 할 일 화면의 그 항목) */
export function PriorityTodoList({ priorityTodos, onTodoSelected, onAllTodosRequested }: PriorityTodoListProps) {
  return (
    <ChartPanel title="먼저 할 일" iconName="checkSquare" description="영상이 많이 나온 곳부터, 새로 만들기·검증·번역·갱신 모두">
      {priorityTodos.length === 0 ? (
        <p className="py-6 text-sm text-text-muted">지금 할 일이 없습니다</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {priorityTodos.map(({ kind, item }, order) => (
            <li key={item.placeKey}>
              <button
                type="button"
                onClick={() => onTodoSelected(kind, item.placeKey)}
                className="grid min-h-14 w-full grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-control py-2.5 text-left transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted"
              >
                <span className="text-right text-xs font-bold text-accent-text tabular-nums">{order + 1}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-bold text-text" title={item.displayName}>{item.displayName}</span>
                  <span className="line-clamp-2 text-xs text-text-muted">{item.why}</span>
                </span>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-text">
                    {todoListShortLabelByKind[kind]}
                  </span>
                  <span className="text-xs text-text-muted tabular-nums">영상 {formatCount(item.videoCount)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={onAllTodosRequested}
        className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-notice border border-border bg-surface text-sm font-bold text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px"
      >
        할 일 모두 보기<Icon name="chevronRight" className="size-4" />
      </button>
    </ChartPanel>
  );
}
