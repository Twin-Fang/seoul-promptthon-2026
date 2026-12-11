import type { CSSProperties } from "react";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import { BarList } from "@/design/components/BarList";
import { ChartPanel } from "../ChartPanel";
import { toKeywordBars } from "@/features/dashboard/dashboardChartData";
import { toKoreanKeywordName, type KeywordKind } from "./keywordLabels";
import { formatViewCount, toTopChannels, WEEK_PERIOD_LABEL } from "./analysisData";
import { CoOccurringPlacesCard } from "./CoOccurringPlacesCard";
import { LanguageRegionCard } from "./LanguageRegionCard";
import { SavedPlacesCard } from "./SavedPlacesCard";

const TOP_THEME_COUNT = 7;
const TOP_FOOD_COUNT = 5;

function ThemesAndFoodsCard({ report }: { report: WeeklyReport }) {
  const themeBars = toKeywordBars(report.topThemes, TOP_THEME_COUNT);
  const foodBars = toKeywordBars(report.topFoods, TOP_FOOD_COUNT);
  const toItems = (kind: KeywordKind, bars: typeof themeBars) =>
    bars.map((bar) => ({ itemKey: `${kind}:${bar.label}`, label: toKoreanKeywordName(bar.label, kind), value: bar.count, valueText: `${formatCount(bar.count)}건` }));
  return (
    <ChartPanel title="뜨는 주제·음식" periodLabel={WEEK_PERIOD_LABEL} description="이 주 영상 글에 나온 횟수 (영상 수)">
      {themeBars.length === 0 && foodBars.length === 0 ? (
        <p className="text-sm text-text-muted">아직 모인 주제와 음식이 없습니다</p>
      ) : (
        <div className="flex flex-col gap-5">
          {themeBars.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-text-muted">주제</h3>
              <BarList chartLabel="주제별 영상 수" items={toItems("theme", themeBars)} />
            </div>
          )}
          {foodBars.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-text-muted">음식</h3>
              <BarList chartLabel="음식별 영상 수" items={toItems("food", foodBars)} />
            </div>
          )}
        </div>
      )}
    </ChartPanel>
  );
}

function ChannelsCard({ report }: { report: WeeklyReport }) {
  const channels = toTopChannels(report.topPlaces);
  return (
    <ChartPanel title="반응 좋은 채널" periodLabel={WEEK_PERIOD_LABEL} description="근거 영상의 조회수 합이 큰 채널">
      {channels.length === 0 ? (
        <p className="text-sm text-text-muted">채널 정보가 있는 영상이 없습니다</p>
      ) : (
        <ul className="flex flex-col">
          {channels.map((channel, channelOrder) => (
            <li
              key={channel.channelTitle}
              style={{ "--seoulit-stagger-order": channelOrder } as CSSProperties}
              className="seoulit-stagger animate-rise grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-border py-2.5 text-sm last:border-b-0"
            >
              <span className="min-w-0 truncate font-semibold text-text" title={channel.channelTitle}>
                {channel.channelTitle}
              </span>
              <span className="text-xs text-text-muted">영상 {formatCount(channel.videoCount)}</span>
              <span className="w-16 text-right font-semibold text-text tabular-nums">{channel.viewCount === null ? "-" : formatViewCount(channel.viewCount)}</span>
            </li>
          ))}
        </ul>
      )}
    </ChartPanel>
  );
}

/** 카드 5개: 윗줄 뜨는 주제·음식 / 언어권별 인기 장소 / (반응 좋은 채널 + 여행자가 저장한 장소 세로), 아랫줄 한 영상에 같이 나온 장소 */
export function AnalysisInsightCards({ report }: { report: WeeklyReport }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-3">
        <ThemesAndFoodsCard report={report} />
        <LanguageRegionCard report={report} />
        <div className="flex min-w-0 flex-col gap-4">
          <ChannelsCard report={report} />
          <SavedPlacesCard />
        </div>
      </div>
      <CoOccurringPlacesCard report={report} />
    </div>
  );
}
