"use client";

import { useMemo, useState } from "react";
import { useTablePageSize } from "@/core/useTablePageSize";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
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

/**
 * 할 일 목록의 거르기·쪽 상태와 그로부터 나온 값
 * 거르기는 탭을 바꿔도 유지, 쪽만 처음으로 (탭 건수도 거른 뒤의 수)
 */
export function useTodoListState(todos: OperatorTodos, kind: TodoListKind) {
  const [filter, setFilter] = useState<TodoFilter>(emptyTodoFilter);
  const [requestedPage, setRequestedPage] = useState({ kind, page: 1 });
  const [pageSize, changeStoredPageSize] = useTablePageSize("todo");
  const items = todos[kind];

  const filterOptions = useMemo(() => buildTodoFilterOptions(items, filter), [items, filter]);
  // 내려받기는 쪽과 관계없이 걸러진 전체
  const visibleItems = useMemo(() => sortTodoItems(filterTodoItems(items, filter), filter.sortKey), [items, filter]);
  const visibleCountByKind = useMemo<Record<TodoListKind, number>>(
    () => ({
      newContent: filterTodoItems(todos.newContent, filter).length,
      verify: filterTodoItems(todos.verify, filter).length,
      translate: filterTodoItems(todos.translate, filter).length,
      outdated: filterTodoItems(todos.outdated, filter).length,
    }),
    [todos, filter],
  );
  const { pageItems, pageCount, page } = paginate(
    visibleItems,
    requestedPage.kind === kind ? requestedPage.page : 1,
    pageSize,
  );

  const changePage = (changedPage: number) => setRequestedPage({ kind, page: changedPage });
  const changePageSize = (changedPageSize: number) => {
    changeStoredPageSize(changedPageSize);
    changePage(1);
  };
  const changeFilter = (changedFilter: TodoFilter) => {
    setFilter(changedFilter);
    changePage(1);
  };

  return {
    filter,
    filterOptions,
    isFiltered: isTodoFilterActive(filter),
    visibleItems,
    visibleCountByKind,
    pageItems,
    page,
    pageCount,
    pageSize,
    changePageSize,
    changeFilter,
    // 정렬은 거르기가 아니라서 그대로
    clearFilter: () => changeFilter({ ...emptyTodoFilter, sortKey: filter.sortKey }),
    changePage,
  };
}
