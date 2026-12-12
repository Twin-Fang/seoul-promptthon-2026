"use client";

import { useState } from "react";
import { useTablePageSize } from "./useTablePageSize";

/** 행 목록 > 현재 쪽 행 (쪽 번호는 범위에 맞춤, 건수 바꾸면 1쪽으로) */
export function usePaginatedRows<Row>(rows: Row[], tableName: string) {
  const [pageSize, changeStoredPageSize] = useTablePageSize(tableName);
  const [requestedPage, setRequestedPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  return {
    pageRows,
    page,
    pageCount,
    pageSize,
    totalCount: rows.length,
    changePage: setRequestedPage,
    changePageSize: (changedPageSize: number) => {
      changeStoredPageSize(changedPageSize);
      setRequestedPage(1);
    },
  };
}
