import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { formatCount } from "@/core/seoulitFormatters";
import type { AreaPlace, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { Badge, type BadgeTone } from "@/design/components/Badge";
import { NO_ISSUE_STATUS_LABEL, toPlaceStatusLabel } from "./areaDisplay";

interface AreaPlaceListProps {
  places: AreaPlace[];
  // 아직 못 불러왔으면 null (상태 칩을 보여 주지 않음)
  todos: OperatorTodos | null;
}

const toneByStatusLabel: Record<string, BadgeTone> = {
  "비짓서울 없음": "alertSolid",
  "확인 필요": "alert",
  "번역 필요": "alert",
  "정보 오래됨": "ink",
  [NO_ISSUE_STATUS_LABEL]: "verified",
};

/** 대표 장소 목록: 이름, 분류·영상·조회수, 할 일 목록에서 찾은 상태 칩 */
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
              <span className="flex flex-wrap items-center gap-x-2 text-sm text-text-muted"><OperatorCategoryLabel category={place.category ?? "기타"} /><span className="tabular-nums">영상 {formatCount(place.videoCount)}개 · 조회 {formatCount(place.viewCount)}회</span></span>
            </div>
            {statusLabel !== null && <Badge tone={toneByStatusLabel[statusLabel] ?? "neutral"}>{statusLabel}</Badge>}
          </li>
        );
      })}
    </ul>
  );
}
