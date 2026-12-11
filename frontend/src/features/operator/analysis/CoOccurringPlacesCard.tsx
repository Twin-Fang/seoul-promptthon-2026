import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import { ChartPanel } from "../ChartPanel";
import { formatViewCount, WEEK_PERIOD_LABEL } from "./analysisData";
import { toCoOccurringPairs } from "./placeInsights";

/** 한 영상에 같이 나온 장소: 같은 영상에 함께 나온 장소 짝 상위 5개 (영상 수, 조회수) */
export function CoOccurringPlacesCard({ report }: { report: WeeklyReport }) {
  const pairs = toCoOccurringPairs(report.topPlaces);
  return (
    <ChartPanel title="한 영상에 같이 나온 장소" periodLabel={WEEK_PERIOD_LABEL} description="함께 소개된 영상이 많은 장소 짝">
      {pairs.length === 0 ? (
        <p className="text-sm text-text-muted">같이 나온 장소가 없습니다</p>
      ) : (
        <ol className="flex flex-col">
          {pairs.map((pair) => (
            <li key={pair.pairKey} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-border py-2.5 text-sm last:border-b-0">
              <span className="min-w-0 truncate font-semibold text-text" title={`${pair.firstPlaceName} + ${pair.secondPlaceName}`}>
                {pair.firstPlaceName} + {pair.secondPlaceName}
              </span>
              <span className="text-xs text-text-muted tabular-nums">영상 {formatCount(pair.videoCount)}</span>
              <span className="w-16 text-right font-semibold text-text tabular-nums">{pair.viewCount === null ? "-" : formatViewCount(pair.viewCount)}</span>
            </li>
          ))}
        </ol>
      )}
    </ChartPanel>
  );
}
