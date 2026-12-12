import { TABLE_PAGE_SIZE_OPTIONS } from "@/core/tablePageSize";
import { Button } from "./Button";

interface TablePaginationProps {
  // 거른 뒤 전체 건수
  totalCount: number;
  page: number;
  pageCount: number;
  pageSize: number;
  onPageChanged: (page: number) => void;
  onPageSizeChanged: (pageSize: number) => void;
}

/** 관리자 표 아래 줄: 왼쪽 "N건 · 쪽", 가운데 "N개씩 보기", 오른쪽 이전 / 다음 (모든 표 공통) */
export function TablePagination({
  totalCount,
  page,
  pageCount,
  pageSize,
  onPageChanged,
  onPageSizeChanged,
}: TablePaginationProps) {
  return (
    <nav aria-label="쪽 이동" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-3">
      <p aria-live="polite" className="text-[0.8125rem] text-text-muted tabular-nums">
        총 {totalCount}건{pageCount > 1 && ` · ${page} / ${pageCount}쪽`}
      </p>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-[0.8125rem] text-text-muted">
          <span className="sr-only">한 쪽에 보일 건수</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChanged(Number(event.target.value))}
            className="seoulit-field h-8 rounded-notice border border-border bg-surface px-2 text-[0.8125rem] text-text"
          >
            {TABLE_PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}개씩 보기
              </option>
            ))}
          </select>
        </label>
        {pageCount > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="small" disabled={page <= 1} onClick={() => onPageChanged(page - 1)}>
              이전
            </Button>
            <Button variant="outline" size="small" disabled={page >= pageCount} onClick={() => onPageChanged(page + 1)}>
              다음
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}
