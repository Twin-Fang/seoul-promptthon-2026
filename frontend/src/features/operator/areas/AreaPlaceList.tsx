import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { formatCount } from "@/core/seoulitFormatters";
import type { AreaPlace, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import type { TodoStatus } from "../todo/todoStatus";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import { mergeAreaPlacesByName } from "../placeNameMerge";
import { NO_ISSUE_STATUS_LABEL, placeStatusLabelByKind, toPlaceStatusLabel } from "./areaDisplay";

interface AreaPlaceListProps {
  places: AreaPlace[];
  // 아직 못 불러왔으면 null (상태 칩을 보여 주지 않음)
  todos: OperatorTodos | null;
}

// 상태 이름 > 할 일 화면과 같은 상태 (같은 색·아이콘), 확인 필요는 사람이 봐야 하는 "후보 있음" 모양
const statusByStatusLabel: Record<string, TodoStatus> = {
  [placeStatusLabelByKind.newContent]: "none",
  [placeStatusLabelByKind.verify]: "candidate",
  [placeStatusLabelByKind.translate]: "translate",
  [placeStatusLabelByKind.outdated]: "outdated",
  [NO_ISSUE_STATUS_LABEL]: "registered",
};

// 합친 장소들 중 처음 문제가 있는 상태 (모두 문제 없으면 "할 일 없음")
function toMergedStatusLabel(todos: OperatorTodos, placeKeys: readonly string[]): string {
  const statusLabels = placeKeys.map((placeKey) => toPlaceStatusLabel(todos, placeKey));
  return statusLabels.find((statusLabel) => statusLabel !== NO_ISSUE_STATUS_LABEL) ?? NO_ISSUE_STATUS_LABEL;
}

/** 대표 장소 목록: 같은 이름은 한 줄로 합쳐 영상 수 합산, 분류·영상·조회수, 할 일 목록에서 찾은 상태 칩 */
export function AreaPlaceList({ places, todos }: AreaPlaceListProps) {
  if (places.length === 0) {
    return <p className="text-sm text-text-muted">이 분류의 장소가 없습니다.</p>;
  }
  return (
    <ul className="grid gap-2 @xl:grid-cols-2">
      {mergeAreaPlacesByName(places).map((place) => {
        const statusLabel = todos === null ? null : toMergedStatusLabel(todos, place.placeKeys);
        return (
          <li key={place.placeKey} className="flex items-start justify-between gap-3 rounded-notice border border-border px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-base font-bold text-text">{place.displayName}</span>
              <span className="flex flex-wrap items-center gap-x-2 text-sm text-text-muted"><OperatorCategoryLabel category={place.category ?? "기타"} /><span className="tabular-nums">영상 {formatCount(place.videoCount)}개 · 조회 {place.viewCount > 0 ? `${formatCount(place.viewCount)}회` : "-"}</span></span>
            </div>
            {statusLabel !== null && (
              <VisitSeoulStatusBadge status={statusByStatusLabel[statusLabel] ?? "checking"} label={statusLabel} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
