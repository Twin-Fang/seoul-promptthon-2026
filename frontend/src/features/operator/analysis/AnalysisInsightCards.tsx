import type { CSSProperties } from "react";
import type { WeeklyReport } from "@/api/seoulitApiTypes";
import { toKoreanLanguageName } from "@/core/languageLabels";
import { formatCount, formatPercent } from "@/core/seoulitFormatters";
import { BarList } from "@/design/components/BarList";
import { ChartPanel } from "../ChartPanel";
import { toKeywordBars } from "@/features/dashboard/dashboardChartData";
import { LanguageChip } from "../LanguageChip";
import { toKoreanKeywordName, type KeywordKind } from "./keywordLabels";
import {
  formatViewCount,
  hasLanguageEdition,
  toLanguageGapRows,
  toTopChannels,
} from "./analysisData";

const TOP_THEME_COUNT = 7;
const TOP_FOOD_COUNT = 5;

// 이 카드들은 선택한 주 하나만 집계 (한눈에 보기·아래 3개월 그래프와 기간이 달라 제목 옆에 밝힘)
const WEEK_PERIOD_LABEL = "선택한 주";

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

function LanguageGapCard({ report }: { report: WeeklyReport }) {
  const gapRows = toLanguageGapRows(report);
  const highlightedRow = gapRows.find((row) => row.isHighlighted);
  return (
    <ChartPanel title="영상 언어 vs 비짓서울 언어판" periodLabel={WEEK_PERIOD_LABEL} description="영상 비중이 큰데 안내가 적은 언어를 찾습니다">
      {gapRows.length === 0 ? (
        <p className="text-sm text-text-muted">비교할 영상이 없습니다</p>
      ) : (
        <>
          <ul aria-label="언어별 영상 비중과 비짓서울 언어판 비중" className="flex flex-col gap-3">
            {gapRows.map((row, rowOrder) => (
              <li key={row.languageCode} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3 text-sm">
                <span className="justify-self-start"><LanguageChip languageCode={row.languageCode} /></span>
                <span className="flex flex-col gap-1" style={{ "--seoulit-stagger-order": rowOrder } as CSSProperties}>
                  <span
                    role="img"
                    aria-label={`영상 비중 ${formatPercent(row.videoShareRatio)}`}
                    className="seoulit-stagger h-1.5 origin-left animate-grow-x bg-accent"
                    style={{ width: `${Math.max(row.videoShareRatio * 100, 1)}%` }}
                  />
                  <span
                    role="img"
                    aria-label={`언어판 비중 ${formatPercent(row.editionShareRatio)}`}
                    className="seoulit-stagger h-1.5 origin-left animate-grow-x bg-border-strong"
                    style={{ width: `${Math.max(row.editionShareRatio * 100, 1)}%` }}
                  />
                </span>
                <span className="w-12 text-right text-xs font-semibold text-text tabular-nums">
                  {row.isHighlighted ? `▲${row.gapPoints}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="flex flex-wrap gap-x-4 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full bg-accent" />
              영상 비중
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full bg-border-strong" />
              비짓서울 언어판 비중
            </span>
          </p>
          {highlightedRow !== undefined && (
            <p className="text-sm text-text">
              {hasLanguageEdition(highlightedRow.languageCode)
                ? `${toKoreanLanguageName(highlightedRow.languageCode)}는 영상 ${formatPercent(highlightedRow.videoShareRatio)}인데 안내는 ${formatPercent(highlightedRow.editionShareRatio)}뿐입니다 (${highlightedRow.gapPoints}%p 차이).`
                : `${toKoreanLanguageName(highlightedRow.languageCode)}는 영상 ${formatPercent(highlightedRow.videoShareRatio)}인데 비짓서울에 ${toKoreanLanguageName(highlightedRow.languageCode)}판이 없습니다.`}
            </p>
          )}
        </>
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

/** 아래 카드 3개: 뜨는 주제·음식, 영상 언어 vs 비짓서울 언어판, 반응 좋은 채널 */
export function AnalysisInsightCards({ report }: { report: WeeklyReport }) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <ThemesAndFoodsCard report={report} />
      <LanguageGapCard report={report} />
      <ChannelsCard report={report} />
    </div>
  );
}
