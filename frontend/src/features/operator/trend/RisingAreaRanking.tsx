import type { CSSProperties } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { toGrowthText } from "../areas/areaGrowth";
import type { OperatorView } from "../operatorNavigation";
import { ChartPanel } from "./TrendCharts";

interface RisingAreaRankingProps {
  rankedAreas: TrendArea[];
  onViewSelected: (view: OperatorView) => void;
}

// 이 순위까지는 번호에 색을 입힘
const HIGHLIGHTED_RANK_COUNT = 3;

/** 급상승 지역 순위: 이전 4주 대비 배수와 막대, 지도로 보기 */
export function RisingAreaRanking({ rankedAreas, onViewSelected }: RisingAreaRankingProps) {
  const highestMultiple = Math.max(...rankedAreas.map((area) => area.recentVideoCount - area.previousVideoCount), 1);
  return (
    <ChartPanel title="급상승 지역" description="이전 4주 → 최근 4주 · 영상 수 변화">
      {rankedAreas.length === 0 ? (
        <p className="py-6 text-sm text-text-muted">지금은 급상승 지역이 없습니다</p>
      ) : (
        <ol className="flex flex-col gap-3.5">
          {rankedAreas.map((area, index) => (
            <li key={area.name} className="grid grid-cols-[1.25rem_minmax(0,5rem)_1fr_auto] items-center gap-3 text-sm">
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
                  style={{ width: `${((area.recentVideoCount - area.previousVideoCount) / highestMultiple) * 100}%`, "--seoulit-stagger-order": index } as CSSProperties}
                  className="seoulit-stagger block h-full origin-left animate-grow-x bg-accent"
                />
              </span>
              <span className="text-sm font-bold whitespace-nowrap text-accent-text tabular-nums">{toGrowthText(area)}</span>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={() => onViewSelected("areas")}
        className="mt-auto h-10 rounded-notice border border-border bg-surface text-sm font-bold text-text transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px"
      >
        지도로 보기 ›
      </button>
    </ChartPanel>
  );
}
