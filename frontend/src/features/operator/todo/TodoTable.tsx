import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import type { TodoListKind } from "./todoFilter";
import { todoListLabelByKind } from "./todoLabels";

interface TodoTableProps {
  kind: TodoListKind;
  items: TodoItem[];
  selectedPlaceKey: string | null;
  // 상세 패널이 열려 있으면 폭이 좁아 보조 열을 뺌
  isDetailOpen: boolean;
  onItemSelected: (item: TodoItem) => void;
}

type OptionalColumn = DataTableColumn<TodoItem> & { isOptional?: boolean };

/** 장소 이름 칸: 이름 + 등록됨 + 동네·분류 */
function renderPlaceCell(item: TodoItem) {
  const subText = [
    item.areaHint,
    item.category === null ? null : toCategoryName(item.category, "ko"),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <span className="font-semibold break-words">{item.displayName}</span>
      {item.isRegistered && (
        <span className="ml-2 align-middle">
          <Badge
            tone="verified"
            title="비짓서울 새 소식에 같은 이름이 올라왔습니다"
          >
            등록됨
          </Badge>
        </span>
      )}
      {subText !== "" && (
        <span className="block text-xs text-text-muted">{subText}</span>
      )}
    </>
  );
}

const viewCountColumn: OptionalColumn = {
  columnKey: "viewCount",
  header: "조회수",
  isNumeric: true,
  renderCell: (item) => formatCount(item.viewCount),
};

const videoCountColumn: OptionalColumn = {
  columnKey: "videoCount",
  header: "영상 수",
  isNumeric: true,
  renderCell: (item) => `${formatCount(item.videoCount)}개`,
};

const videoLanguageColumn: OptionalColumn = {
  columnKey: "videoLanguages",
  header: "영상 언어",
  isOptional: true,
  renderCell: (item) => (
    <span className="text-text-muted">
      {Object.entries(item.videoCountByLanguage)
        .map(
          ([languageCode, videoCount]) =>
            `${toKoreanLanguageName(languageCode)} ${videoCount}`,
        )
        .join(" · ")}
    </span>
  ),
};

const columnsByKind: Record<TodoListKind, OptionalColumn[]> = {
  newContent: [
    { columnKey: "place", header: "장소", renderCell: renderPlaceCell },
    viewCountColumn,
    videoCountColumn,
    videoLanguageColumn,
  ],
  verify: [
    {
      columnKey: "place",
      header: "영상에 나온 이름",
      renderCell: renderPlaceCell,
    },
    viewCountColumn,
    videoCountColumn,
    {
      columnKey: "representativeVideo",
      header: "대표 영상",
      isOptional: true,
      renderCell: (item) =>
        item.videos.length === 0 ? (
          "-"
        ) : (
          <span className="text-text-muted">
            {item.videos[0].title ?? "제목 없음"}
            {item.videos[0].channelTitle && ` · ${item.videos[0].channelTitle}`}
          </span>
        ),
    },
  ],
  translate: [
    { columnKey: "place", header: "장소", renderCell: renderPlaceCell },
    viewCountColumn,
    videoCountColumn,
    {
      columnKey: "missingLanguages",
      header: "빠진 언어",
      renderCell: (item) => (
        <span className="flex flex-wrap gap-1">
          {item.missingLanguages.map((languageCode) => (
            <Badge key={languageCode} tone="outline" title={languageCode}>
              {toKoreanLanguageName(languageCode)}
            </Badge>
          ))}
        </span>
      ),
    },
  ],
  outdated: [
    { columnKey: "place", header: "장소", renderCell: renderPlaceCell },
    {
      columnKey: "lastUpdatedOn",
      header: "마지막 수정일",
      renderCell: (item) => (
        <span className="font-mono tabular-nums">
          {item.lastUpdatedOn ?? "-"}
        </span>
      ),
    },
    viewCountColumn,
    videoCountColumn,
  ],
};

/** 할 일 표: 목록 종류마다 열이 다름, 행을 누르면 상세 (패널이 열려 있으면 보조 열 숨김) */
export function TodoTable({
  kind,
  items,
  selectedPlaceKey,
  isDetailOpen,
  onItemSelected,
}: TodoTableProps) {
  const columns = columnsByKind[kind].filter(
    (column) => !(isDetailOpen && column.isOptional),
  );
  return (
    <DataTable
      caption={todoListLabelByKind[kind]}
      columns={columns}
      rows={items}
      getRowKey={(item) => item.placeKey}
      onRowSelected={onItemSelected}
      isRowSelected={(item) => item.placeKey === selectedPlaceKey}
    />
  );
}
