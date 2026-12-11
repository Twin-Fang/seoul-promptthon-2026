"use client";

import { useMemo, useState } from "react";
import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { saveBlobAsFile } from "@/core/saveBlobAsFile";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { TodoFilterBar } from "./TodoFilterBar";
import { TodoPagination } from "./TodoPagination";
import { TodoTable } from "./TodoTable";
import {
  buildTodoFilterOptions,
  emptyTodoFilter,
  filterTodoItems,
  isTodoFilterActive,
  paginate,
  sortTodoItems,
  type TodoFilter,
  type TodoListKind,
} from "./todoFilter";
import { toTodoCsv, toTodoMarkdown } from "./todoExport";
import { todoListEmptyTextByKind, todoListLabelByKind } from "./todoLabels";

const PAGE_SIZE = 20;
const exportLabelers = {
  toCategoryName: (categoryCode: string) => toCategoryName(categoryCode, "ko"),
  toLanguageName: toKoreanLanguageName,
};

function formatResultCount(totalCount: number, visibleCount: number): string {
  return visibleCount === totalCount
    ? `${totalCount}곳`
    : `${totalCount}곳 중 ${visibleCount}곳`;
}

interface TodoListPanelProps {
  kind: TodoListKind;
  items: TodoItem[];
  selectedPlaceKey: string | null;
  isDetailOpen: boolean;
  onItemSelected: (item: TodoItem) => void;
}

/** 할 일 목록 1개: 거르기 줄 + 건수·내려받기 + 표(20개씩) + 쪽 이동 (거르기·쪽 상태는 목록을 바꾸면 처음으로) */
export function TodoListPanel({
  kind,
  items,
  selectedPlaceKey,
  isDetailOpen,
  onItemSelected,
}: TodoListPanelProps) {
  const [filter, setFilter] = useState<TodoFilter>(emptyTodoFilter);
  const [requestedPage, setRequestedPage] = useState(1);

  const filterOptions = useMemo(
    () => buildTodoFilterOptions(items, kind),
    [items, kind],
  );
  // 내려받기는 쪽과 관계없이 걸러진 전체
  const visibleItems = useMemo(
    () => sortTodoItems(filterTodoItems(items, kind, filter), kind),
    [items, kind, filter],
  );
  const { pageItems, pageCount, page } = paginate(
    visibleItems,
    requestedPage,
    PAGE_SIZE,
  );
  const isFiltered = isTodoFilterActive(filter);

  const changeFilter = (changedFilter: TodoFilter) => {
    setFilter(changedFilter);
    setRequestedPage(1);
  };

  const downloadList = (format: "csv" | "md") => {
    const fileContent =
      format === "csv"
        ? toTodoCsv(visibleItems, exportLabelers)
        : toTodoMarkdown(
            todoListLabelByKind[kind],
            visibleItems,
            exportLabelers,
          );
    const mimeType = format === "csv" ? "text/csv" : "text/markdown";
    saveBlobAsFile(
      new Blob([fileContent], { type: `${mimeType};charset=utf-8` }),
      `seoulit-${todoListLabelByKind[kind].replace(/\s+/g, "-")}.${format}`,
    );
  };

  return (
    <section
      aria-label={todoListLabelByKind[kind]}
      className="flex flex-col gap-3"
    >
      <TodoFilterBar
        kind={kind}
        filter={filter}
        options={filterOptions}
        onFilterChanged={changeFilter}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-muted" aria-live="polite">
          {formatResultCount(items.length, visibleItems.length)}
          {isFiltered && (
            <Button
              variant="ghost"
              size="small"
              className="ml-1"
              onClick={() => changeFilter(emptyTodoFilter)}
            >
              조건 지우기
            </Button>
          )}
        </p>
        <div
          role="group"
          aria-label="지금 보는 목록 내려받기"
          className="flex gap-2"
        >
          <Button
            variant="outline"
            size="small"
            disabled={visibleItems.length === 0}
            onClick={() => downloadList("csv")}
          >
            CSV
          </Button>
          <Button
            variant="outline"
            size="small"
            disabled={visibleItems.length === 0}
            onClick={() => downloadList("md")}
          >
            Markdown
          </Button>
        </div>
      </div>
      {visibleItems.length === 0 ? (
        <EmptyState
          title={
            items.length === 0
              ? todoListEmptyTextByKind[kind]
              : "조건에 맞는 곳이 없습니다."
          }
          description={
            items.length === 0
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
            isDetailOpen={isDetailOpen}
            onItemSelected={onItemSelected}
          />
          <TodoPagination
            page={page}
            pageCount={pageCount}
            onPageChanged={setRequestedPage}
          />
        </>
      )}
    </section>
  );
}
