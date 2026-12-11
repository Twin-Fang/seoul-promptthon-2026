import { Button } from "@/design/components/Button";

interface TodoPaginationProps {
  page: number;
  pageCount: number;
  onPageChanged: (page: number) => void;
}

/** 쪽 이동: 이전 / 현재 쪽 / 다음 (쪽이 하나뿐이면 그리지 않음) */
export function TodoPagination({
  page,
  pageCount,
  onPageChanged,
}: TodoPaginationProps) {
  if (pageCount <= 1) {
    return null;
  }
  return (
    <nav
      aria-label="쪽 이동"
      className="mt-4 flex items-center justify-center gap-4"
    >
      <Button
        variant="outline"
        size="small"
        disabled={page <= 1}
        onClick={() => onPageChanged(page - 1)}
      >
        이전
      </Button>
      <span className="text-sm text-text-muted tabular-nums" aria-live="polite">
        <span className="font-semibold text-text">{page}</span> / {pageCount}쪽
      </span>
      <Button
        variant="outline"
        size="small"
        disabled={page >= pageCount}
        onClick={() => onPageChanged(page + 1)}
      >
        다음
      </Button>
    </nav>
  );
}
