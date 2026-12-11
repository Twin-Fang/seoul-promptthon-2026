import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { toCategoryName } from "@/core/categoryLabels";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount } from "@/core/seoulitFormatters";
import { Badge } from "@/design/components/Badge";
import { DataTable, type DataTableColumn } from "@/design/components/DataTable";
import {
  toRelatedContentView,
  type RelatedContentEntries,
} from "./relatedContentQueue";
import { RelatedContentCell } from "./RelatedContentSection";
import type { TodoListKind } from "./todoFilter";
import { formatCompactViewCount, toDottedDate } from "./todoFormatters";
import { todoListLabelByKind } from "./todoLabels";

interface TodoTableProps {
  kind: TodoListKind;
  items: TodoItem[];
  selectedPlaceKey: string | null;
  // 상세 패널이 열려 있으면 폭이 좁아 보조 열을 뺌
  isDetailOpen: boolean;
  // 새로 만들 콘텐츠의 "비짓서울" 칸에 쓰는 관련 콘텐츠 답 (이름별)
  relatedContentEntries: RelatedContentEntries;
  onItemSelected: (item: TodoItem) => void;
}

type OptionalColumn = DataTableColumn<TodoItem> & { isOptional?: boolean };

/** 장소 이름 칸: 굵은 이름 + 등록됨 + 동네·분류 */
function renderPlaceCell(item: TodoItem) {
  const subText = [
    item.areaHint,
    item.category === null ? null : toCategoryName(item.category, "ko"),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <span className="font-bold break-words">{item.displayName}</span>
      {item.isRegistered && (
        <span className="ml-1.5 align-middle">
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

const placeColumn: OptionalColumn = {
  columnKey: "place",
  header: "장소",
  renderCell: renderPlaceCell,
};

const viewCountColumn: OptionalColumn = {
  columnKey: "viewCount",
  header: "조회수",
  isNumeric: true,
  renderCell: (item) => (
    <span className="font-bold">{formatCompactViewCount(item.viewCount)}</span>
  ),
};

const videoCountColumn: OptionalColumn = {
  columnKey: "videoCount",
  header: "영상",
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

const representativeVideoColumn: OptionalColumn = {
  columnKey: "representativeVideo",
  header: "대표 영상",
  isOptional: true,
  renderCell: (item) => {
    const [video] = item.videos;
    if (video === undefined) {
      return <span className="text-text-muted">-</span>;
    }
    const metaText = [
      video.channelTitle,
      video.language === null ? null : toKoreanLanguageName(video.language),
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <>
        <span className="break-words">{video.title ?? "제목 없음"}</span>
        {metaText !== "" && (
          <span className="block text-xs text-text-muted">{metaText}</span>
        )}
      </>
    );
  },
};

const missingLanguageColumn: OptionalColumn = {
  columnKey: "missingLanguages",
  header: "없는 언어판",
  renderCell: (item) => (
    <span className="flex flex-wrap gap-1">
      {item.missingLanguages.map((languageCode) => (
        <span
          key={languageCode}
          title={languageCode}
          className="rounded-full border border-border px-2 py-px text-[0.71875rem] font-semibold whitespace-nowrap"
        >
          {toKoreanLanguageName(languageCode)}
        </span>
      ))}
    </span>
  ),
};

const lastUpdatedColumn: OptionalColumn = {
  columnKey: "lastUpdatedOn",
  header: "마지막 수정일",
  renderCell: (item) => (
    <span className="font-bold whitespace-nowrap tabular-nums">
      {item.lastUpdatedOn === null ? "-" : toDottedDate(item.lastUpdatedOn)}
    </span>
  ),
};

/** 목록 종류 > 열 (새로 만들 콘텐츠만 관련 콘텐츠 답이 필요) */
function toColumns(
  kind: TodoListKind,
  relatedContentEntries: RelatedContentEntries,
): OptionalColumn[] {
  switch (kind) {
    case "newContent":
      return [
        placeColumn,
        viewCountColumn,
        videoCountColumn,
        videoLanguageColumn,
        {
          columnKey: "visitSeoul",
          header: "비짓서울",
          renderCell: (item) => (
            <RelatedContentCell
              relatedContentView={toRelatedContentView(
                relatedContentEntries[item.displayName],
              )}
            />
          ),
        },
      ];
    case "verify":
      return [
        { ...placeColumn, header: "영상에 나온 이름" },
        viewCountColumn,
        videoCountColumn,
        representativeVideoColumn,
      ];
    case "translate":
      return [placeColumn, viewCountColumn, videoCountColumn, missingLanguageColumn];
    case "outdated":
      return [placeColumn, lastUpdatedColumn, viewCountColumn, videoCountColumn];
  }
}

/** 할 일 표: 목록 종류마다 열이 다름, 행을 누르면 상세 (패널이 열려 있으면 보조 열 숨김) */
export function TodoTable({
  kind,
  items,
  selectedPlaceKey,
  isDetailOpen,
  relatedContentEntries,
  onItemSelected,
}: TodoTableProps) {
  const columns = toColumns(kind, relatedContentEntries).filter(
    (column) => !(isDetailOpen && column.isOptional),
  );
  return (
    <DataTable
      appearance="card"
      caption={todoListLabelByKind[kind]}
      columns={columns}
      rows={items}
      getRowKey={(item) => item.placeKey}
      onRowSelected={onItemSelected}
      isRowSelected={(item) => item.placeKey === selectedPlaceKey}
    />
  );
}
