"use client";

import { useMemo, useState } from "react";
import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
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

// 한 쪽에 보이는 행 수 (가로 스크롤 없는 밀집 표, 한 화면에 들어오는 분량)
const PAGE_SIZE = 10;

/**
 * 고른 할 일 목록의 거르기·쪽 상태와 그로부터 나온 값
 * 목록 종류가 바뀌면 거르기와 쪽을 처음으로 (그리는 중에 바뀐 종류를 알아채 맞춤)
 */
export function useTodoListState(items: TodoItem[], kind: TodoListKind) {
  const [listState, setListState] = useState({
    kind,
    filter: emptyTodoFilter,
    requestedPage: 1,
  });
  const currentState =
    listState.kind === kind
      ? listState
      : { kind, filter: emptyTodoFilter, requestedPage: 1 };
  if (currentState !== listState) {
    setListState(currentState);
  }
  const { filter, requestedPage } = currentState;

  const filterOptions = useMemo(
    () => buildTodoFilterOptions(items),
    [items],
  );
  // 내려받기는 쪽과 관계없이 걸러진 전체
  const visibleItems = useMemo(
    () => sortTodoItems(filterTodoItems(items, filter), filter.sortKey),
    [items, filter],
  );
  const { pageItems, pageCount, page } = paginate(
    visibleItems,
    requestedPage,
    PAGE_SIZE,
  );

  const changeFilter = (changedFilter: TodoFilter) =>
    setListState({ kind, filter: changedFilter, requestedPage: 1 });
  const changePage = (changedPage: number) =>
    setListState({ kind, filter, requestedPage: changedPage });

  return {
    filter,
    filterOptions,
    isFiltered: isTodoFilterActive(filter),
    visibleItems,
    pageItems,
    page,
    pageCount,
    changeFilter,
    clearFilter: () => changeFilter(emptyTodoFilter),
    changePage,
  };
}
