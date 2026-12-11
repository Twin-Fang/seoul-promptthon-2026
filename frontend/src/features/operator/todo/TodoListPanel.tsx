import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { EmptyState } from "@/design/components/EmptyState";
import type { RelatedContentEntries } from "./relatedContentQueue";
import { TodoFilterBar } from "./TodoFilterBar";
import { TodoPagination } from "./TodoPagination";
import { TodoTable } from "./TodoTable";
import {
  type TodoFilter,
  type TodoFilterOptions,
  type TodoListKind,
} from "./todoFilter";
import { todoListEmptyTextByKind, todoListLabelByKind } from "./todoLabels";

interface TodoListPanelProps {
  kind: TodoListKind;
  // 이 목록의 전체 건수, 거른 뒤 건수
  totalCount: number;
  visibleCount: number;
  pageItems: TodoItem[];
  page: number;
  pageCount: number;
  filter: TodoFilter;
  filterOptions: TodoFilterOptions;
  isFiltered: boolean;
  selectedPlaceKey: string | null;
  relatedContentEntries: RelatedContentEntries;
  onFilterChanged: (filter: TodoFilter) => void;
  onFilterCleared: () => void;
  onPageChanged: (page: number) => void;
  onItemSelected: (item: TodoItem) => void;
}

/** 할 일 목록 1개: 거르기 한 줄 + 표(지금 쪽) + 쪽 이동, 비어 있으면 안내 */
export function TodoListPanel({
  kind,
  totalCount,
  visibleCount,
  pageItems,
  page,
  pageCount,
  filter,
  filterOptions,
  isFiltered,
  selectedPlaceKey,
  relatedContentEntries,
  onFilterChanged,
  onFilterCleared,
  onPageChanged,
  onItemSelected,
}: TodoListPanelProps) {
  return (
    <section
      aria-label={todoListLabelByKind[kind]}
      className="mt-5 flex flex-col gap-2.5"
    >
      <TodoFilterBar
        kind={kind}
        filter={filter}
        options={filterOptions}
        totalCount={totalCount}
        visibleCount={visibleCount}
        isFiltered={isFiltered}
        onFilterChanged={onFilterChanged}
        onFilterCleared={onFilterCleared}
      />
      {visibleCount === 0 ? (
        <EmptyState
          title={
            totalCount === 0
              ? todoListEmptyTextByKind[kind]
              : "조건에 맞는 곳이 없습니다."
          }
          description={
            totalCount === 0
              ? "새로 올라오는 곳이 생기면 이 목록에 나타납니다."
              : "거르기 조건을 바꾸거나 지워 보세요."
          }
        />
      ) : (
        <>
          <TodoTable
            kind={kind}
            items={pageItems}
            selectedPlaceKey={selectedPlaceKey}
            isDetailOpen={selectedPlaceKey !== null}
            relatedContentEntries={relatedContentEntries}
            onItemSelected={onItemSelected}
          />
          <TodoPagination
            page={page}
            pageCount={pageCount}
            onPageChanged={onPageChanged}
          />
        </>
      )}
    </section>
  );
}
