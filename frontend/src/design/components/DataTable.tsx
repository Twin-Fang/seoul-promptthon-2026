import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export interface DataTableColumn<Row> {
  columnKey: string;
  header: string;
  renderCell: (row: Row) => ReactNode;
  // 숫자 열은 오른쪽 정렬
  isNumeric?: boolean;
  // 좁은 화면에서 숨길 열
  isHiddenOnSmallScreen?: boolean;
}

interface DataTableProps<Row> {
  caption: string;
  columns: Array<DataTableColumn<Row>>;
  rows: Row[];
  getRowKey: (row: Row, rowIndex: number) => string;
  // 있으면 행 전체가 눌림
  onRowSelected?: (row: Row) => void;
  // 지금 열어 본 행 (옅은 면으로 표시)
  isRowSelected?: (row: Row) => boolean;
}

/** 표: 줄무늬·외곽선 없음, 작은 대문자 머리 아래 잉크 1px 선, 행(49) 아래 옅은 1px 선, 행 선택·열어 본 행 표시 지원 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  onRowSelected,
  isRowSelected,
}: DataTableProps<Row>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-text">
            {columns.map((column) => (
              <th
                key={column.columnKey}
                scope="col"
                className={joinClassNames(
                  "label-caps h-10 px-3 whitespace-nowrap first:pl-0 last:pr-0",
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
              tabIndex={onRowSelected ? 0 : undefined}
              aria-current={isRowSelected?.(row) ? "true" : undefined}
              onClick={onRowSelected ? () => onRowSelected(row) : undefined}
              onKeyDown={
                onRowSelected
                  ? (keyboardEvent) => {
                      if (keyboardEvent.key === "Enter") {
                        onRowSelected(row);
                      }
                    }
                  : undefined
              }
              className={joinClassNames(
                "h-12 border-b border-border transition-colors duration-(--seoulit-duration-fast)",
                onRowSelected && "cursor-pointer hover:bg-surface-muted",
                isRowSelected?.(row) && "bg-surface-muted",
              )}
            >
              {columns.map((column) => (
                <td
                  key={column.columnKey}
                  className={joinClassNames(
                    "px-3 py-2.5 align-middle text-text first:pl-0 last:pr-0",
                    column.isNumeric && "text-right font-mono whitespace-nowrap tabular-nums",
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
