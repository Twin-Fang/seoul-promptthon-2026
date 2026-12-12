import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { TablePagination } from "@/design/components/TablePagination";
import { EmptyState } from "@/design/components/EmptyState";
import type { RelatedContentEntries } from "./relatedContentQueue";
import { TodoTable } from "./TodoTable";
import type { TodoListKind } from "./todoFilter";
import { todoListEmptyTextByKind } from "./todoLabels";

interface TodoListPanelProps {
  kind: TodoListKind;
  // 이 목록의 전체 건수, 거른 뒤 건수
  totalCount: number;
  visibleCount: number;
  pageItems: TodoItem[];
  page: number;
  pageCount: number;
  pageSize: number;
  referenceDate: string;
  selectedPlaceKey: string | null;
  relatedContentEntries: RelatedContentEntries;
  onPageChanged: (page: number) => void;
  onPageSizeChanged: (pageSize: number) => void;
  onItemSelected: (item: TodoItem) => void;
}

/** 할 일 목록 1개: 둥근 테두리 판 안에 표 + 아래 줄(건수·쪽 이동), 비어 있으면 안내 */
export function TodoListPanel({
  kind,
  totalCount,
  visibleCount,
  pageItems,
  page,
  pageCount,
  pageSize,
  referenceDate,
  selectedPlaceKey,
  relatedContentEntries,
  onPageChanged,
  onPageSizeChanged,
  onItemSelected,
}: TodoListPanelProps) {
  if (visibleCount === 0) {
    return (
      <EmptyState
        title={
          totalCount === 0
            ? todoListEmptyTextByKind[kind]
            : "조건에 맞는 곳이 없습니다."
        }
        description={
          totalCount === 0
            ? "새로 올라오는 곳이 생기면 이 목록에 나타납니다."
            : "검색어나 필터를 바꿔 보세요."
        }
      />
    );
  }
  return (
    <div className="overflow-hidden rounded-input border border-border">
      {/* 좁은 화면에서는 표를 가로로 밀어 봄 */}
      <div className="overflow-x-auto">
        <TodoTable
          kind={kind}
          items={pageItems}
          selectedPlaceKey={selectedPlaceKey}
          referenceDate={referenceDate}
          relatedContentEntries={relatedContentEntries}
          onItemSelected={onItemSelected}
        />
      </div>
      <TablePagination
        totalCount={visibleCount}
        page={page}
        pageCount={pageCount}
        pageSize={pageSize}
        onPageChanged={onPageChanged}
        onPageSizeChanged={onPageSizeChanged}
      />
    </div>
  );
}
