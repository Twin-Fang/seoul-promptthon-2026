import { Button } from "@/design/components/Button";

interface TodoPaginationProps {
  visibleCount: number;
  page: number;
  pageCount: number;
  onPageChanged: (page: number) => void;
}

/** 표 아래 줄: 왼쪽에 "N건 표시", 오른쪽에 이전 / 다음 (쪽이 하나뿐이면 단추는 그리지 않음) */
export function TodoPagination({
  visibleCount,
  page,
  pageCount,
  onPageChanged,
}: TodoPaginationProps) {
  return (
    <nav
      aria-label="쪽 이동"
      className="flex items-center justify-between gap-4 border-t border-border px-4 py-3"
    >
      <p aria-live="polite" className="text-[0.8125rem] text-text-muted tabular-nums">
        {visibleCount}건 표시
        {pageCount > 1 && ` · ${page} / ${pageCount}쪽`}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="small"
            disabled={page <= 1}
            onClick={() => onPageChanged(page - 1)}
          >
            이전
          </Button>
          <Button
            variant="outline"
            size="small"
            disabled={page >= pageCount}
            onClick={() => onPageChanged(page + 1)}
          >
            다음
          </Button>
        </div>
      )}
    </nav>
  );
}
