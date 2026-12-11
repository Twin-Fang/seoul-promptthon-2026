import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { Icon } from "@/design/components/Icon";
import { toAreaChange, toDeltaText } from "./areaGrowth";

interface AreaRankingChipsProps {
  ranking: TrendArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
}

/** 급상승 순위에서 지역을 선택하면 지도와 상세가 함께 바뀜 */
export function AreaRankingChips({ ranking, selectedName, onAreaSelected }: AreaRankingChipsProps) {
  if (ranking.length === 0) return null;
  return (
    <nav aria-label="급상승 순위" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 inline-flex items-center gap-1.5 text-sm text-text-muted"><Icon name="trendingUp" className="size-4 text-accent-text" />급상승 순위</span>
      {ranking.map((area, rankIndex) => (
        <button
          key={area.name}
          type="button"
          aria-pressed={area.name === selectedName}
          onClick={() => onAreaSelected(area.name)}
          className={joinClassNames(
            "inline-flex items-baseline gap-2 rounded-notice border bg-surface px-4 py-2 text-base font-bold text-text",
            "transition-[border-color,transform] duration-(--seoulit-duration-fast) active:scale-[0.98]",
            area.name === selectedName ? "border-accent" : "border-border hover:border-border-strong",
          )}
        >
          <span className="min-w-5 text-right text-sm tabular-nums">{rankIndex + 1}</span><span>{area.name}</span>
          <span className="font-extrabold text-accent-text tabular-nums">{toAreaChange(area).label} ({toDeltaText(area)})</span>
        </button>
      ))}
    </nav>
  );
}
