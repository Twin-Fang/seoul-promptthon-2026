import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import { Icon } from "@/design/components/Icon";
import { toGrowthText } from "./areaGrowth";

interface AreaRankingChipsProps {
  // 급상승 지역 (배수 높은 순)
  risingAreas: TrendArea[];
  // 새로 등장한 지역 (이전 4주 0, 최근 영상 많은 순)
  newlyAppearedAreas: TrendArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
}

interface ChipRowProps {
  rowLabel: string;
  areas: TrendArea[];
  selectedName: string | null;
  onAreaSelected: (name: string) => void;
  toChipValueText: (area: TrendArea) => string;
}

function ChipRow({ rowLabel, areas, selectedName, onAreaSelected, toChipValueText }: ChipRowProps) {
  if (areas.length === 0) return null;
  return (
    <nav aria-label={`${rowLabel} 순위`} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 inline-flex items-center gap-2 text-sm text-text-muted"><Icon name="trendingUp" className="size-4 text-accent-text" />{rowLabel}</span>
      {areas.map((area, rankIndex) => (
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
          <span className="font-extrabold whitespace-nowrap text-accent-text tabular-nums">{toChipValueText(area)}</span>
        </button>
      ))}
    </nav>
  );
}

/** 순위 칩 줄: "급상승" 한 줄 + "새로 등장" 한 줄 (둘 다 없으면 줄 전체를 숨김), 누르면 그 지역 선택 */
export function AreaRankingChips({ risingAreas, newlyAppearedAreas, selectedName, onAreaSelected }: AreaRankingChipsProps) {
  if (risingAreas.length === 0 && newlyAppearedAreas.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <ChipRow rowLabel="급상승" areas={risingAreas} selectedName={selectedName} onAreaSelected={onAreaSelected} toChipValueText={toGrowthText} />
      <ChipRow
        rowLabel="새로 등장"
        areas={newlyAppearedAreas}
        selectedName={selectedName}
        onAreaSelected={onAreaSelected}
        toChipValueText={(area) => `최근 4주 ${area.recentVideoCount}개`}
      />
    </div>
  );
}
