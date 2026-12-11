import type { AreaPlace, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import type { TodoStatus } from "../todo/todoStatus";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import { toAreaCategoryLabel } from "./areaCategoryName";
import { NO_ISSUE_STATUS_LABEL, toPlaceStatusLabel } from "./areaDisplay";

interface AreaPlaceListProps {
  places: AreaPlace[];
  // 아직 못 불러왔으면 null (상태 칩을 보여 주지 않음)
  todos: OperatorTodos | null;
}

// 상태 이름 > 할 일 화면과 같은 상태 (같은 색·아이콘), 확인 필요는 사람이 봐야 하는 "후보 있음" 모양
const statusByStatusLabel: Record<string, TodoStatus> = {
  "비짓서울 없음": "none",
  "확인 필요": "candidate",
  "번역 필요": "translate",
  "정보 오래됨": "outdated",
  [NO_ISSUE_STATUS_LABEL]: "registered",
};

/** 대표 장소 목록: 이름, 분류·영상 수, 할 일 목록에서 찾은 상태 칩 */
export function AreaPlaceList({ places, todos }: AreaPlaceListProps) {
  if (places.length === 0) {
    return <p className="text-sm text-text-muted">이 분류의 장소가 없습니다.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {places.map((place) => {
        const statusLabel = todos === null ? null : toPlaceStatusLabel(todos, place.placeKey);
        return (
          <li key={place.placeKey} className="flex items-start justify-between gap-3 rounded-notice border border-border px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-base font-bold text-text">{place.displayName}</span>
              <span className="text-sm text-text-muted">{toAreaCategoryLabel(place.category)} · 영상 {place.videoCount}개</span>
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
