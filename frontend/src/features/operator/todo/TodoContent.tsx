"use client";

import { useState } from "react";
import type { OperatorTodos, TodoItem } from "@/api/seoulitOperatorApiTypes";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { DownloadButton, OperatorPageHeader } from "../OperatorPageHeader";
import { VISIT_SEOUL_CONTENT_TITLE } from "../operatorNavigation";
import { downloadTodoList } from "./downloadTodoList";
import { toRelatedContentView } from "./relatedContentQueue";
import { TodoDrawer } from "./TodoDrawer";
import { TodoHistoryPanel } from "./TodoHistoryPanel";
import { TodoFilterBar } from "./TodoFilterBar";
import { TodoListPanel } from "./TodoListPanel";
import { TodoSummary } from "./TodoSummary";
import { TodoTabs } from "./TodoTabs";
import type { TodoListKind } from "./todoFilter";
import { toDottedDate } from "./todoFormatters";
import { toVisibleTodoKinds } from "./todoLabels";
import { buildTodoSummaryCards } from "./todoMetrics";
import { toTodoStatus } from "./todoStatus";
import { useRelatedContent } from "./useRelatedContent";
import { useTodoListState } from "./useTodoListState";

/** 할 일 화면 머리의 한 줄: 기간 · 분석한 쇼츠 수 */
function toTodoSubtitle(todos: OperatorTodos): string {
  const period = `${toDottedDate(todos.periodStart)} ~ ${toDottedDate(todos.periodEnd)}`;
  return `${period} · 분석한 쇼츠 ${todos.totalVideoCount}개`;
}

/** 닫은 서랍의 행으로 초점을 돌려줌 */
function focusTableRow(placeKey: string) {
  window.requestAnimationFrame(() => {
    document
      .querySelector<HTMLElement>(`tr[data-row-key="${CSS.escape(placeKey)}"]`)
      ?.focus();
  });
}

export interface TodoFocus {
  kind: TodoListKind;
  placeKey: string;
}

interface TodoContentProps {
  todos: OperatorTodos;
  // 왼쪽 메뉴·탭에서 고른 목록
  requestedKind: TodoListKind;
  onKindSelected: (kind: TodoListKind) => void;
  // 처음 열 항목 (없으면 서랍을 닫은 채 시작)
  initialFocus: TodoFocus | null;
  onReloadRequested: () => void;
}

/** 할 일 본문: 머리(내려받기) > 요약 숫자 > 탭 > 필터 줄 > 표 + 오른쪽 서랍 */
export function TodoContent({ todos, requestedKind, onKindSelected, initialFocus, onReloadRequested }: TodoContentProps) {
  const visibleKinds = toVisibleTodoKinds(todos.isVisitSeoulCheckAvailable);
  // 처리 내역 탭을 보는 중 (4목록 탭과 둘 중 하나)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  // 한눈에 보기에서 항목을 눌러 왔으면 그 항목(서랍)을 바로 엶
  const [selectedPlaceKey, setSelectedPlaceKey] = useState<string | null>(initialFocus?.placeKey ?? null);
  const selectedKind = visibleKinds.includes(requestedKind)
    ? requestedKind
    : visibleKinds[0];
  const list = useTodoListState(todos, selectedKind);
  // 다시 불러와 목록이 바뀌어도 같은 장소를 찾아 보여 줌
  const selectedItem: TodoItem | null =
    todos[selectedKind].find((item) => item.placeKey === selectedPlaceKey) ??
    null;

  // 후보 조회는 새로 만들기만 (열어 둔 항목이 먼저), 한 번에 하나씩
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
  const selectedRelatedContentView =
    selectedKind === "newContent" && selectedItem !== null
      ? toRelatedContentView(relatedContentEntries[selectedItem.displayName])
      : null;

  const header = (
    <OperatorPageHeader
      title={VISIT_SEOUL_CONTENT_TITLE}
      subtitle={toTodoSubtitle(todos)}
      actions={(["csv", "md"] as const).map((format) => (
        <DownloadButton
          key={format}
          label={format === "csv" ? "CSV" : "Markdown"}
          isDisabled={list.visibleItems.length === 0}
          onDownloadRequested={() =>
            downloadTodoList(selectedKind, list.visibleItems, format)
          }
        />
      ))}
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

  const closeDrawer = () => {
    if (selectedPlaceKey !== null) {
      focusTableRow(selectedPlaceKey);
    }
    setSelectedPlaceKey(null);
  };

  return (
    <>
      {header}
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        {!todos.isVisitSeoulCheckAvailable && (
          <InlineStatus tone="warning">
            비짓서울과 비교하는 기능을 지금 쓸 수 없어 “장소 확인” 목록만 보여
            드립니다.
          </InlineStatus>
        )}
        {todos.uncheckedPlaceCount > 0 && (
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
        )}
        <TodoSummary cards={buildTodoSummaryCards(todos)} />
        <TodoTabs
          kinds={visibleKinds}
          countByKind={list.visibleCountByKind}
          selectedKind={selectedKind}
          isHistorySelected={isHistoryOpen}
          onKindSelected={(kind) => {
            setIsHistoryOpen(false);
            onKindSelected(kind);
            setSelectedPlaceKey(null);
          }}
          onHistorySelected={() => {
            setIsHistoryOpen(true);
            setSelectedPlaceKey(null);
          }}
        />
        {isHistoryOpen ? (
          <TodoHistoryPanel onReverted={onReloadRequested} />
        ) : (
          <>
        <TodoFilterBar
          filter={list.filter}
          options={list.filterOptions}
          isFiltered={list.isFiltered}
          onFilterChanged={list.changeFilter}
          onFilterCleared={list.clearFilter}
        />
        <TodoListPanel
          kind={selectedKind}
          totalCount={todos[selectedKind].length}
          visibleCount={list.visibleItems.length}
          pageItems={list.pageItems}
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          referenceDate={todos.periodEnd}
          selectedPlaceKey={selectedItem?.placeKey ?? null}
          relatedContentEntries={relatedContentEntries}
          onPageChanged={list.changePage}
          onPageSizeChanged={list.changePageSize}
          onItemSelected={(item) => setSelectedPlaceKey(item.placeKey)}
        />
          </>
        )}
      </div>
      <TodoDrawer
        item={selectedItem}
        status={
          selectedItem === null
            ? "none"
            : toTodoStatus(selectedKind, selectedItem, selectedRelatedContentView)
        }
        relatedContentView={selectedRelatedContentView}
        kind={selectedKind}
        onResolved={() => {
          setSelectedPlaceKey(null);
          onReloadRequested();
        }}
        onCloseRequested={closeDrawer}
      />
    </>
  );
}
