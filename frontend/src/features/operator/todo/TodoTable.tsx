import type { TodoItem } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import {
  toRelatedContentView,
  type RelatedContentEntries,
} from "./relatedContentQueue";
import { toKoreanNeighborhoodName } from "./neighborhoodLabel";
import type { TodoListKind } from "./todoFilter";
import { todoLastColumnHeaderByKind, todoListLabelByKind } from "./todoLabels";
import { toTodoStatus } from "./todoStatus";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import {
  LastColumnCell,
  LatestVideoCell,
  PlaceCell,
  VideoCountCell,
  VideoLanguageCell,
  ViewCountCell,
} from "./TodoTableCells";

interface TodoTableProps {
  kind: TodoListKind;
  items: TodoItem[];
  selectedPlaceKey: string | null;
  // 최근 영상·경과 개월의 기준일 (분석 기간 끝)
  referenceDate: string;
  // 후보 조회 답 (새로 만들기만 조회, 이름별)
  relatedContentEntries: RelatedContentEntries;
  onItemSelected: (item: TodoItem) => void;
}

// 열 폭 (합 100%, 가로 스크롤 없이 1280 폭에 들어가게 고정 배분)
const columnWidthClasses = [
  "w-[22%]",
  "w-[8%]",
  "w-[10%]",
  "w-[20%]",
  "w-[7%]",
  "w-[7%]",
  "w-[10%]",
  "w-[16%]",
];

/** 할 일 밀집 표: 행을 누르면 서랍, 행은 차례로 떠오르고 영상 막대는 0에서 자람 */
export function TodoTable({
  kind,
  items,
  selectedPlaceKey,
  referenceDate,
  relatedContentEntries,
  onItemSelected,
}: TodoTableProps) {
  const highestVideoCount = Math.max(...items.map((item) => item.videoCount), 1);
  const headers = [
    "장소",
    "지역",
    "영상",
    "영상 언어",
    "조회수",
    "최근 영상",
    "비짓서울",
    todoLastColumnHeaderByKind[kind],
  ];
  return (
    <table className="w-full min-w-[64rem] table-fixed border-collapse text-left text-[0.8125rem]">
      <caption className="sr-only">{todoListLabelByKind[kind]}</caption>
      <colgroup>
        {headers.map((header, columnIndex) => (
          <col key={header} className={columnWidthClasses[columnIndex]} />
        ))}
      </colgroup>
      <thead>
        <tr className="border-b border-border bg-surface-muted">
          {headers.map((header) => (
            <th
              key={header}
              scope="col"
              className="h-9.5 px-3 text-xs font-semibold whitespace-nowrap text-text-muted first:pl-4"
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((item, rowIndex) => {
          const relatedContentView =
            kind === "newContent"
              ? toRelatedContentView(relatedContentEntries[item.displayName])
              : null;
          return (
            <tr
              key={`${kind}-${item.placeKey}`}
              data-row-key={item.placeKey}
              tabIndex={0}
              aria-current={item.placeKey === selectedPlaceKey ? "true" : undefined}
              onClick={() => onItemSelected(item)}
              onKeyDown={(keyboardEvent) => {
                if (keyboardEvent.key === "Enter") {
                  keyboardEvent.preventDefault();
                  onItemSelected(item);
                }
              }}
              style={{ ["--seoulit-stagger-order" as string]: rowIndex }}
              className={joinClassNames(
                "seoulit-stagger animate-rise cursor-pointer border-b border-border transition-colors duration-(--seoulit-duration-fast) last:border-b-0 hover:bg-surface-muted focus-visible:-outline-offset-2",
                item.placeKey === selectedPlaceKey &&
                  "bg-surface-muted outline outline-text -outline-offset-1",
              )}
            >
              <td className="px-3 py-2.5 pl-4 align-middle">
                <PlaceCell item={item} />
              </td>
              <td className="truncate px-3 py-2.5 align-middle">
                {item.areaHint === null ? "-" : toKoreanNeighborhoodName(item.areaHint)}
              </td>
              <td className="px-3 py-2.5 align-middle">
                <VideoCountCell
                  videoCount={item.videoCount}
                  fillRatio={item.videoCount / highestVideoCount}
                />
              </td>
              <td className="px-3 py-2.5 align-middle">
                <VideoLanguageCell item={item} />
              </td>
              <td className="px-3 py-2.5 align-middle">
                <ViewCountCell item={item} />
              </td>
              <td className="px-3 py-2.5 align-middle">
                <LatestVideoCell item={item} />
              </td>
              <td className="px-3 py-2.5 align-middle">
                <VisitSeoulStatusBadge status={toTodoStatus(kind, item, relatedContentView)} />
              </td>
              <td className="px-3 py-2.5 align-middle">
                <LastColumnCell kind={kind} item={item} referenceDate={referenceDate} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
