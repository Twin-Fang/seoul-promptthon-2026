import { formatCount } from "@/core/seoulitFormatters";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import type { TodoListKind } from "./todoFilter";
import { todoListHintByKind, todoListIconNameByKind, todoListLabelByKind } from "./todoLabels";

interface TodoTabsProps {
  kinds: readonly TodoListKind[];
  countByKind: Record<TodoListKind, number>;
  selectedKind: TodoListKind;
  onKindSelected: (kind: TodoListKind) => void;
  // 처리 내역 탭 (4목록과 같은 줄, 고르면 목록 탭은 모두 해제)
  isHistorySelected: boolean;
  onHistorySelected: () => void;
}

// 목록 종류 > 아이콘 색 (고른 탭은 잉크 바탕이라 글자색을 따름)
const iconClassNameByKind: Record<TodoListKind, string> = {
  newContent: "text-accent-text",
  verify: "text-caution",
  translate: "text-tag-purple",
  outdated: "text-text-muted",
};

/** 할 일 목록 탭 4개(건수 포함) + 고른 탭의 한 줄 설명 */
export function TodoTabs({
  kinds,
  countByKind,
  selectedKind,
  onKindSelected,
  isHistorySelected,
  onHistorySelected,
}: TodoTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <nav aria-label="할 일 종류" className="flex flex-wrap gap-2">
        {kinds.map((kind) => {
          const isSelected = !isHistorySelected && kind === selectedKind;
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onKindSelected(kind)}
              className={joinClassNames(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors duration-(--seoulit-duration-fast)",
                isSelected
                  ? "border-inverse bg-inverse text-on-inverse"
                  : "border-border bg-surface text-text hover:border-text",
              )}
            >
              <Icon
                name={todoListIconNameByKind[kind]}
                className={joinClassNames("size-4", !isSelected && iconClassNameByKind[kind])}
              />
              {todoListLabelByKind[kind]}
              <span className="font-semibold tabular-nums opacity-70">
                {formatCount(countByKind[kind])}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={isHistorySelected}
          onClick={onHistorySelected}
          className={joinClassNames(
            "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors duration-(--seoulit-duration-fast)",
            isHistorySelected
              ? "border-inverse bg-inverse text-on-inverse"
              : "border-border bg-surface text-text hover:border-text",
          )}
        >
          <Icon name="check" className={joinClassNames("size-4", !isHistorySelected && "text-verified")} />
          처리 내역
        </button>
      </nav>
      {!isHistorySelected && (
        <p className="min-w-0 flex-1 text-[0.8125rem] text-text-muted">
          {todoListHintByKind[selectedKind]}
        </p>
      )}
    </div>
  );
}
