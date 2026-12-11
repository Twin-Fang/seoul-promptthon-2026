"use client";

import { useState, type ReactNode } from "react";
import type { OperatorTodos, TodoItem } from "@/api/seoulitOperatorApiTypes";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { joinClassNames } from "@/design/joinClassNames";
import { DownloadButton, OperatorPageHeader } from "../OperatorPageHeader";
import { downloadTodoList } from "./downloadTodoList";
import { toDottedDate } from "./todoFormatters";
import { toRelatedContentView } from "./relatedContentQueue";
import { TodoDetailPanel } from "./TodoDetailPanel";
import { TodoListPanel } from "./TodoListPanel";
import { TodoSummaryTabs } from "./TodoSummaryTabs";
import type { TodoListKind } from "./todoFilter";
import { todoListKinds } from "./todoLabels";
import { useRelatedContent } from "./useRelatedContent";
import { useTodoListState } from "./useTodoListState";

// 비짓서울과 비교하는 기능을 못 쓸 때 보여 주는 목록 (실재 확인만으로 고른 목록)
const KINDS_WITHOUT_VISIT_SEOUL_CHECK: readonly TodoListKind[] = ["verify"];

/** 할 일 화면 머리의 한 줄: 기간 · 분석한 쇼츠 수 */
function toTodoSubtitle(todos: OperatorTodos): string {
  const period = `${toDottedDate(todos.periodStart)} ~ ${toDottedDate(todos.periodEnd)}`;
  return `${period} · 분석한 쇼츠 ${todos.totalVideoCount}개`;
}

/** 닫은 상세의 행으로 초점을 돌려줌 (표가 다시 그려진 뒤) */
function focusTableRow(placeKey: string) {
  window.requestAnimationFrame(() => {
    document
      .querySelector<HTMLElement>(`tr[data-row-key="${CSS.escape(placeKey)}"]`)
      ?.focus();
  });
}

interface TodoContentProps {
  todos: OperatorTodos;
  onReloadRequested: () => void;
  // 표 아래에 붙는 요약 블록
  children?: ReactNode;
}

/** 할 일 본문: 머리(내려받기) > 건수 요약 > 거르기·표 + 오른쪽에 붙는 상세 패널 */
export function TodoContent({ todos, onReloadRequested, children }: TodoContentProps) {
  const visibleKinds = todos.isVisitSeoulCheckAvailable
    ? todoListKinds
    : KINDS_WITHOUT_VISIT_SEOUL_CHECK;
  const [requestedKind, setRequestedKind] =
    useState<TodoListKind>("newContent");
  const [selectedPlaceKey, setSelectedPlaceKey] = useState<string | null>(null);
  const selectedKind = visibleKinds.includes(requestedKind)
    ? requestedKind
    : visibleKinds[0];
  const list = useTodoListState(todos[selectedKind], selectedKind);
  // 다시 불러와 목록이 바뀌어도 같은 장소를 찾아 보여 줌
  const selectedItem: TodoItem | null =
    todos[selectedKind].find((item) => item.placeKey === selectedPlaceKey) ??
    null;
  const isDetailOpen = selectedItem !== null;

  // 관련 콘텐츠는 새로 만들 콘텐츠의 지금 쪽만 (열어 둔 항목이 먼저), 한 번에 하나씩
  const relatedContentNames =
    selectedKind === "newContent"
      ? [
          ...new Set([
            ...(selectedItem === null ? [] : [selectedItem.displayName]),
            ...list.pageItems.map((item) => item.displayName),
          ]),
        ]
      : [];
  const relatedContentEntries = useRelatedContent(relatedContentNames);

  const downloadActions = (["csv", "md"] as const).map((format) => (
    <DownloadButton
      key={format}
      label={format === "csv" ? "CSV" : "Markdown"}
      isDisabled={list.visibleItems.length === 0}
      onDownloadRequested={() =>
        downloadTodoList(selectedKind, list.visibleItems, format)
      }
    />
  ));
  const header = (
    <OperatorPageHeader
      title="할 일"
      subtitle={toTodoSubtitle(todos)}
      actions={downloadActions}
    />
  );

  const hasNothingToDo =
    visibleKinds.every((kind) => todos[kind].length === 0) &&
    todos.uncheckedPlaceCount === 0;
  if (hasNothingToDo) {
    return (
      <>
        {header}
        <div className="px-4 py-6 sm:px-7">
          <EmptyState
            title="지금 할 일이 없습니다"
            description={`${todos.periodStart} ~ ${todos.periodEnd} 영상에 나온 장소 중 새로 만들거나 고칠 곳이 없습니다.`}
          />
        </div>
      </>
    );
  }

  const selectKind = (kind: TodoListKind) => {
    setRequestedKind(kind);
    setSelectedPlaceKey(null);
  };
  const closeDetail = () => {
    if (selectedPlaceKey !== null) {
      focusTableRow(selectedPlaceKey);
    }
    setSelectedPlaceKey(null);
  };

  return (
    <div className={joinClassNames(isDetailOpen && "lg:mr-102")}>
      {header}
      <div className="flex flex-col px-4 pt-5.5 pb-14 sm:px-7">
        {!todos.isVisitSeoulCheckAvailable && (
          <div className="mb-4">
            <InlineStatus tone="warning">
              비짓서울과 비교하는 기능을 지금 쓸 수 없어 “확인 필요” 목록만
              보여 드립니다.
            </InlineStatus>
          </div>
        )}
        {todos.uncheckedPlaceCount > 0 && (
          <div className="mb-4">
            <InlineStatus
              tone="info"
              action={
                <Button variant="outline" size="small" onClick={onReloadRequested}>
                  다시 불러오기
                </Button>
              }
            >
              {todos.uncheckedPlaceCount}곳은 확인하지 못했습니다.
            </InlineStatus>
          </div>
        )}
        <TodoSummaryTabs
          kinds={visibleKinds}
          countByKind={{
            newContent: todos.newContent.length,
            verify: todos.verify.length,
            translate: todos.translate.length,
            outdated: todos.outdated.length,
          }}
          selectedKind={selectedKind}
          isCompact={isDetailOpen}
          onKindSelected={selectKind}
        />
        <TodoListPanel
          kind={selectedKind}
          totalCount={todos[selectedKind].length}
          visibleCount={list.visibleItems.length}
          pageItems={list.pageItems}
          page={list.page}
          pageCount={list.pageCount}
          filter={list.filter}
          filterOptions={list.filterOptions}
          isFiltered={list.isFiltered}
          selectedPlaceKey={selectedItem?.placeKey ?? null}
          relatedContentEntries={relatedContentEntries}
          onFilterChanged={list.changeFilter}
          onFilterCleared={list.clearFilter}
          onPageChanged={list.changePage}
          onItemSelected={(item) => setSelectedPlaceKey(item.placeKey)}
        />
        {children}
      </div>
      {selectedItem !== null && (
        <TodoDetailPanel
          key={selectedItem.placeKey}
          kind={selectedKind}
          item={selectedItem}
          relatedContentView={
            selectedKind === "newContent"
              ? toRelatedContentView(relatedContentEntries[selectedItem.displayName])
              : null
          }
          onCloseRequested={closeDetail}
        />
      )}
    </div>
  );
}
