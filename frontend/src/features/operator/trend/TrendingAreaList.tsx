import type { CSSProperties } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { toGrowthText } from "../areas/areaGrowth";
import { ChartPanel } from "../ChartPanel";

interface TrendingAreaListProps {
  trendingAreas: TrendArea[];
  // 뜨는 지역을 아직 불러오는 중 (빈 목록과 구분)
  isLoading: boolean;
  // 지역을 누르면 뜨는 지역 화면에서 그 지역을 고른 채로 엶
  onAreaSelected: (areaName: string) => void;
  onAllAreasRequested: () => void;
}

// 이 순위까지는 번호에 색을 입힘
const HIGHLIGHTED_RANK_COUNT = 3;

/** 뜨는 지역 5곳: 급상승 먼저, 이어서 새로 등장 (이전 4주 → 최근 4주 영상 수 변화), 누르면 그 지역 */
export function TrendingAreaList({ trendingAreas, isLoading, onAreaSelected, onAllAreasRequested }: TrendingAreaListProps) {
  const highestIncrease = Math.max(...trendingAreas.map((area) => area.recentVideoCount - area.previousVideoCount), 1);
  return (
    <ChartPanel title="뜨는 지역" description="이전 4주 → 최근 4주 영상 수 변화, 급상승 먼저">
      {trendingAreas.length === 0 ? (
        <p className="py-6 text-sm text-text-muted">{isLoading ? "지역을 불러오는 중입니다" : "지금 뜨는 지역이 없습니다"}</p>
      ) : (
        <ol className="flex flex-1 flex-col divide-y divide-border">
          {trendingAreas.map((area, index) => (
            <li key={area.name} className="flex flex-1">
              <button
                type="button"
                onClick={() => onAreaSelected(area.name)}
                className="grid min-h-14 w-full grid-cols-[1.25rem_minmax(0,6rem)_1fr_auto] items-center gap-3 rounded-control py-2.5 text-left text-sm transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted"
              >
                <span
                  className={joinClassNames(
                    "grid size-5 place-items-center rounded-full text-xs font-extrabold tabular-nums",
                    index < HIGHLIGHTED_RANK_COUNT ? "bg-accent/15 text-accent-text" : "text-text-muted",
                  )}
                >
                  {index + 1}
                </span>
                <span className="truncate font-bold text-text" title={area.name}>{area.name}</span>
                <span className="h-2 overflow-hidden bg-border">
                  <span
                    aria-hidden
                    style={{ width: `${(Math.max(area.recentVideoCount - area.previousVideoCount, 0) / highestIncrease) * 100}%`, "--seoulit-stagger-order": index } as CSSProperties}
                    className="seoulit-stagger block h-full origin-left animate-grow-x bg-accent"
                  />
                </span>
                <span className="text-sm font-bold whitespace-nowrap text-accent-text tabular-nums">{toGrowthText(area)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={onAllAreasRequested}
        className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-notice border border-border bg-surface text-sm font-bold text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px"
      >
        지도로 보기<Icon name="chevronRight" className="size-4" />
      </button>
    </ChartPanel>
  );
}
