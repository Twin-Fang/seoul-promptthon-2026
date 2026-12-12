"use client";

import { useState } from "react";
import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import { formatCount } from "@/core/seoulitFormatters";
import type { AreaPlace, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { Button } from "@/design/components/Button";
import { Icon } from "@/design/components/Icon";
import { listFoldMessages } from "@/i18n/listFoldMessages";
import type { TodoListKind } from "../todo/todoFilter";
import type { TodoStatus } from "../todo/todoStatus";
import { VisitSeoulStatusBadge } from "../VisitSeoulStatusBadge";
import { mergeAreaPlacesByName } from "../placeNameMerge";
import { NO_ISSUE_STATUS_LABEL, findPlaceTodoEntry, placeStatusLabelByKind, type AreaTodoEntry } from "./areaDisplay";

interface AreaPlaceListProps {
  places: AreaPlace[];
  // 아직 못 불러왔으면 null (상태 칩을 보여 주지 않음)
  todos: OperatorTodos | null;
  // 할 일이 있는 장소를 누르면 그 할 일의 상세를 엶
  onTodoSelected: (entry: AreaTodoEntry) => void;
}

// 할 일 목록 > 할 일 화면과 같은 상태 (같은 색·아이콘)
const statusByTodoKind: Record<TodoListKind, TodoStatus> = {
  newContent: "none",
  verify: "needsVerification",
  translate: "translate",
  outdated: "outdated",
};

// 처음 보이는 장소 수, "더 보기"를 누를 때마다 늘어나는 장소 수
const INITIAL_PLACE_COUNT = 6;
const ADDITIONAL_PLACE_COUNT = 10;

const CARD_CLASS_NAME = "flex h-full w-full items-start justify-between gap-3 rounded-notice border border-border px-4 py-3 text-left";

/** 대표 장소 목록: 같은 이름은 한 줄로 합쳐 영상 수 합산, 분류·영상·조회수, 상태 칩 (할 일이 있는 장소만 눌러 상세를 엶), 많으면 나눠서 더 보기 */
export function AreaPlaceList({ places, todos, onTodoSelected }: AreaPlaceListProps) {
  const [visiblePlaceCount, setVisiblePlaceCount] = useState(INITIAL_PLACE_COUNT);
  if (places.length === 0) {
    return <p className="text-sm text-text-muted">이 분류의 장소가 없습니다.</p>;
  }
  const mergedPlaces = mergeAreaPlacesByName(places);
  const hiddenPlaceCount = Math.max(mergedPlaces.length - visiblePlaceCount, 0);
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
        {mergedPlaces.slice(0, visiblePlaceCount).map((place) => {
          const todoEntry = todos === null ? null : findPlaceTodoEntry(todos, place.placeKeys);
          const placeSummary = (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-base font-bold text-text">{place.displayName}</span>
              <span className="flex flex-wrap items-center gap-x-2 text-sm text-text-muted"><OperatorCategoryLabel category={place.category ?? "기타"} /><span className="tabular-nums">영상 {formatCount(place.videoCount)}개 · 조회 {place.viewCount > 0 ? `${formatCount(place.viewCount)}회` : "-"}</span></span>
            </span>
          );
          return (
            <li key={place.placeKey}>
              {todoEntry === null ? (
                <div className={CARD_CLASS_NAME}>
                  {placeSummary}
                  {todos !== null && <VisitSeoulStatusBadge status="registered" label={NO_ISSUE_STATUS_LABEL} />}
                </div>
              ) : (
                <button
                  type="button"
                  data-row-key={todoEntry.item.placeKey}
                  onClick={() => onTodoSelected(todoEntry)}
                  className={`${CARD_CLASS_NAME} cursor-pointer transition-colors duration-(--seoulit-duration-fast) hover:border-text hover:bg-surface-muted`}
                >
                  {placeSummary}
                  <span className="flex shrink-0 items-center gap-1">
                    <VisitSeoulStatusBadge
                      status={statusByTodoKind[todoEntry.kind]}
                      label={placeStatusLabelByKind[todoEntry.kind]}
                    />
                    <Icon name="chevronRight" className="size-4 text-text-muted" />
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {mergedPlaces.length > INITIAL_PLACE_COUNT && (
        <div className="flex justify-center gap-2">
          {hiddenPlaceCount > 0 && (
            <Button variant="outline" size="small" onClick={() => setVisiblePlaceCount(visiblePlaceCount + ADDITIONAL_PLACE_COUNT)}>
              {listFoldMessages.ko.expandLabel} ({formatCount(hiddenPlaceCount)}곳 남음)
            </Button>
          )}
          {visiblePlaceCount > INITIAL_PLACE_COUNT && (
            <Button variant="outline" size="small" onClick={() => setVisiblePlaceCount(INITIAL_PLACE_COUNT)}>
              {listFoldMessages.ko.collapseLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
