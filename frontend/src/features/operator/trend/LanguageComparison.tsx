import type { CSSProperties } from "react";
import { toLanguageColor } from "@/core/languageColors";
import { formatPercent } from "@/core/seoulitFormatters";
import { joinClassNames } from "@/design/joinClassNames";
import { ChartPanel } from "./TrendCharts";
import { toLanguageShareLabel } from "./trendLabels";
import type { LanguageComparisonEntry } from "./trendSummary";

/** 영상 언어 대 번역 필요: 언어별 영상 비중 막대와 그 언어 안내가 없어 번역이 필요한 장소 수 막대 */
export function LanguageComparison({ entries }: { entries: LanguageComparisonEntry[] }) {
  const highestRatio = Math.max(...entries.map((entry) => entry.videoRatio), 0.01);
  const highestTranslateCount = Math.max(...entries.map((entry) => entry.translateNeededPlaceCount), 1);
  return (
    <ChartPanel title="영상 언어 대 번역 필요" description="영상 비중이 큰데 안내가 없어 번역이 필요한 장소가 많은 언어를 찾습니다">
      <ul className="flex flex-col gap-4">
        {entries.map((entry, index) => (
          <li key={entry.language} className="grid grid-cols-[5rem_1fr] items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 font-bold whitespace-nowrap text-text">
              <span aria-hidden className={joinClassNames("size-2 shrink-0 rounded-full", toLanguageColor(entry.language).backgroundClassName)} />
              {toLanguageShareLabel(entry.language)}
            </span>
            <div className="flex flex-col gap-1.5" style={{ "--seoulit-stagger-order": index } as CSSProperties}>
              <span className="flex items-center gap-2">
                <span aria-hidden style={{ width: `${(entry.videoRatio / highestRatio) * 100}%` }} className="seoulit-stagger h-2.5 origin-left animate-grow-x bg-accent" />
                <span className="shrink-0 text-xs font-semibold text-text tabular-nums">영상 {formatPercent(entry.videoRatio)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span aria-hidden style={{ width: `${(entry.translateNeededPlaceCount / highestTranslateCount) * 100}%` }} className="seoulit-stagger h-2.5 min-w-0.5 origin-left animate-grow-x bg-text-faint" />
                <span className="shrink-0 text-xs text-text-muted tabular-nums">번역 필요 {entry.translateNeededPlaceCount}곳</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-4 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2 bg-accent" />영상 비중</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2 bg-text-faint" />번역 필요 장소 수</span>
      </p>
    </ChartPanel>
  );
}
