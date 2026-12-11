import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { toGrowthText } from "./areaGrowth";

interface AreaRankingChipsProps {
  ranking: TrendArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
}

/** 급상승 순위 칩 줄: "1. 망원동 ×3.7 (+9)", 누르면 그 지역 선택 */
export function AreaRankingChips({ ranking, selectedName, onAreaSelected }: AreaRankingChipsProps) {
  if (ranking.length === 0) return null;
  return (
    <nav aria-label="급상승 순위" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-text-muted">급상승 순위</span>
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
          <span>{rankIndex + 1}. {area.name}</span>
          <span className="font-extrabold whitespace-nowrap text-accent-text tabular-nums">{toGrowthText(area)}</span>
        </button>
      ))}
    </nav>
  );
}
