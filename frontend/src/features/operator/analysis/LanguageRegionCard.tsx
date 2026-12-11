import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import { ChartPanel } from "../ChartPanel";
import { LanguageChip } from "../LanguageChip";
import { WEEK_PERIOD_LABEL } from "./analysisData";
import { toLanguageRegionRows } from "./placeInsights";

/** 언어권별 인기 장소: 영상이 많은 외국어 3개마다 그 언어 영상에 많이 나온 장소 5곳 */
export function LanguageRegionCard({ report }: { report: WeeklyReport }) {
  const regionRows = toLanguageRegionRows(report);
  return (
    <ChartPanel title="언어권별 인기 장소" periodLabel={WEEK_PERIOD_LABEL} description="그 언어 영상에 많이 나온 장소 (영상 수)">
      {regionRows.length === 0 ? (
        <p className="text-sm text-text-muted">외국어 영상이 아직 없습니다</p>
      ) : (
        <div className="flex flex-col gap-4">
          {regionRows.map((row) => (
            <div key={row.languageCode} className="flex flex-col gap-1.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-text-muted">
                <LanguageChip languageCode={row.languageCode} />
                영상 {formatCount(row.videoCount)}
              </h3>
              <ol className="flex flex-col">
                {row.places.map((place) => (
                  <li key={place.displayName} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-border py-1.5 text-sm last:border-b-0">
                    <span className="min-w-0 truncate font-semibold text-text" title={place.displayName}>{place.displayName}</span>
                    <span className="text-xs text-text-muted tabular-nums">영상 {formatCount(place.videoCount)}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </ChartPanel>
  );
}
