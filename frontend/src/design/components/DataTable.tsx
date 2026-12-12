"use client";

import type { ReactNode } from "react";
import { usePaginatedRows } from "@/core/usePaginatedRows";
import { joinClassNames } from "../joinClassNames";
import { TablePagination } from "./TablePagination";

export interface DataTableColumn<Row> {
  columnKey: string;
  header: string;
  renderCell: (row: Row) => ReactNode;
  // 숫자 열은 오른쪽 정렬
  isNumeric?: boolean;
  // 좁은 화면에서 숨길 열
  isHiddenOnSmallScreen?: boolean;
}

// plain 잉크 머리 선만 (대시보드), card 둥근 테두리 판 + 옅은 머리 줄 (운영자 화면)
export type DataTableAppearance = "plain" | "card";

interface DataTableProps<Row> {
  caption: string;
  columns: Array<DataTableColumn<Row>>;
  rows: Row[];
  getRowKey: (row: Row, rowIndex: number) => string;
  // 있으면 행 전체가 눌림
  onRowSelected?: (row: Row) => void;
  // 지금 열어 본 행 (옅은 면으로 표시)
  isRowSelected?: (row: Row) => boolean;
  appearance?: DataTableAppearance;
  // 있으면 표 아래에 쪽 나누기 (기본 20건, 10·20·50개씩 보기, 이 이름으로 선택값 저장)
  paginationName?: string;
}

const classNamesByAppearance: Record<
  DataTableAppearance,
  {
    wrapper: string;
    headRow: string;
    head: string;
    row: string;
    cell: string;
    numericCell: string;
    selectedRow: string;
  }
> = {
  plain: {
    wrapper: "overflow-x-auto",
    headRow: "border-b border-text",
    head: "label-caps h-10 px-3 first:pl-0 last:pr-0",
    row: "h-12 border-b border-border",
    cell: "px-3 py-2.5 first:pl-0 last:pr-0",
    numericCell: "font-mono",
    selectedRow: "bg-surface-muted",
  },
  card: {
    wrapper: "overflow-x-auto rounded-input border border-border",
    headRow: "border-b border-border bg-surface-muted",
    head: "h-9.5 px-3.5 text-xs font-semibold text-text-muted",
    row: "border-b border-border last:border-b-0 focus-visible:-outline-offset-2",
    cell: "px-3.5 py-2.75",
    numericCell: "",
    selectedRow: "bg-surface-muted outline outline-text -outline-offset-1",
  },
};

/** 표: 줄무늬 없음, plain 은 작은 대문자 머리 아래 잉크 1px 선, card 는 둥근 테두리 판, 행 선택·열어 본 행 표시 지원 (행에 data-row-key) */
function DataTableBody<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  onRowSelected,
  isRowSelected,
  appearance = "plain",
}: DataTableProps<Row>) {
  const classNames = classNamesByAppearance[appearance];
  return (
    <div className={classNames.wrapper}>
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className={classNames.headRow}>
            {columns.map((column) => (
              <th
                key={column.columnKey}
                scope="col"
                className={joinClassNames(
                  classNames.head,
                  "whitespace-nowrap",
                  column.isNumeric && "text-right",
                  column.isHiddenOnSmallScreen && "hidden md:table-cell",
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={getRowKey(row, rowIndex)}
              data-row-key={getRowKey(row, rowIndex)}
              tabIndex={onRowSelected ? 0 : undefined}
              aria-current={isRowSelected?.(row) ? "true" : undefined}
              onClick={onRowSelected ? () => onRowSelected(row) : undefined}
              onKeyDown={
                onRowSelected
                  ? (keyboardEvent) => {
                      if (keyboardEvent.key === "Enter") {
                        // 열린 화면으로 초점이 옮겨 가도 같은 키가 그 단추를 누르지 않게
                        keyboardEvent.preventDefault();
                        onRowSelected(row);
                      }
                    }
                  : undefined
              }
              className={joinClassNames(
                classNames.row,
                "transition-colors duration-(--seoulit-duration-fast)",
                onRowSelected && "cursor-pointer hover:bg-surface-muted",
                isRowSelected?.(row) && classNames.selectedRow,
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.columnKey}
                  className={joinClassNames(
                    classNames.cell,
                    "align-middle text-text",
                    column.isNumeric &&
                      joinClassNames(
                        "text-right whitespace-nowrap tabular-nums",
                        classNames.numericCell,
                      ),
                    column.isHiddenOnSmallScreen && "hidden md:table-cell",
                  )}
                >
                  {column.renderCell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 쪽 나누기를 켠 표 (paginationName 이 있을 때) */
function PaginatedDataTable<Row>({ paginationName, rows, ...tableProps }: DataTableProps<Row> & { paginationName: string }) {
  const pagination = usePaginatedRows(rows, paginationName);
  return (
    <div className="flex flex-col">
      <DataTableBody {...tableProps} rows={pagination.pageRows} />
      <TablePagination
        totalCount={pagination.totalCount}
        page={pagination.page}
        pageCount={pagination.pageCount}
        pageSize={pagination.pageSize}
        onPageChanged={pagination.changePage}
        onPageSizeChanged={pagination.changePageSize}
      />
    </div>
  );
}

/** 데이터 표: 머리 줄 + 행, paginationName 을 주면 쪽 나누기 포함 */
export function DataTable<Row>({ paginationName, ...tableProps }: DataTableProps<Row>) {
  return paginationName === undefined ? <DataTableBody {...tableProps} /> : <PaginatedDataTable {...tableProps} paginationName={paginationName} />;
}
