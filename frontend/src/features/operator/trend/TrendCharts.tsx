"use client";

import type { ReactNode } from "react";
import type { ChartConfiguration } from "chart.js";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { toLanguageColor } from "@/core/languageColors";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import { readClassBackgroundColor, type ChartColors } from "@/design/charts/readChartColors";
import { toLanguageShareLabel } from "./trendLabels";
import {
  OTHER_LANGUAGE,
  collectUniqueVideos,
  toTopPlacesByViews,
  toWeeklyVideoSeries,
} from "./trendData";

// 상위 장소 그래프에 그리는 장소 수
const TOP_PLACE_COUNT = 8;
// 막대·선 모서리와 선 굵기
const BAR_RADIUS = 3;
const LINE_WIDTH = 2;
// 범례 점 크기와 항목 사이 간격 (글자보다 작게)
const LEGEND_POINT_SIZE = 6;
const LEGEND_ITEM_PADDING = 16;

interface ChartPanelProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** 그래프 한 칸: 제목 + 읽는 법 한 줄 + 그래프 */
export function ChartPanel({ title, description, children }: ChartPanelProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-notice border border-border bg-surface p-5">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-extrabold text-text">{title}</h2>
        <p className="text-xs text-text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

/** 공통 축·범례 설정 (눈금 글자색, 격자색) */
function toAxisOptions(colors: ChartColors) {
  return {
    ticks: { color: colors.mutedText },
    grid: { color: colors.grid },
    border: { display: false },
  };
}

const languageSeriesOrder = ["en", "ja", "zh", OTHER_LANGUAGE] as const;

/** 언어 코드 > 선 색 (표·상세와 같은 언어 색) */
function languageColor(language: string): string {
  return readClassBackgroundColor(toLanguageColor(language).backgroundClassName);
}

/** 주간 쇼츠 영상 수 추이: 언어별 선 */
export function WeeklyVideoChart({ todos }: { todos: OperatorTodos }) {
  const series = toWeeklyVideoSeries(collectUniqueVideos(todos), todos.periodEnd);
  return (
    <ChartCanvas
      ariaLabel="주별 쇼츠 영상 수를 언어별로 보여 주는 선 그래프"
      dependencyKey={JSON.stringify(series)}
      heightClassName="h-64"
      createConfiguration={(colors): ChartConfiguration<"line"> => ({
        type: "line",
        data: {
          labels: series.weekStarts.map((weekStart) => weekStart.slice(5).replace("-", ".")),
          datasets: languageSeriesOrder.map((language) => ({
            label: toLanguageShareLabel(language),
            data: series.countsByLanguage[language],
            borderColor: languageColor(language),
            backgroundColor: languageColor(language),
            borderWidth: LINE_WIDTH,
            tension: 0,
            pointRadius: 2,
          })),
        },
        options: {
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { labels: { color: colors.mutedText, usePointStyle: true, boxWidth: LEGEND_POINT_SIZE, boxHeight: LEGEND_POINT_SIZE, padding: LEGEND_ITEM_PADDING } } },
          scales: {
            x: { ...toAxisOptions(colors), grid: { display: false } },
            y: { ...toAxisOptions(colors), beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
          },
        },
      })}
    />
  );
}

/** 조회수 많은 장소: 가로 막대 (비짓서울에 등록된 곳은 회색) */
export function TopPlacesChart({ todos }: { todos: OperatorTodos }) {
  const places = toTopPlacesByViews(todos, TOP_PLACE_COUNT);
  return (
    <ChartCanvas
      ariaLabel="조회수가 많은 장소를 보여 주는 가로 막대 그래프"
      dependencyKey={JSON.stringify(places.map((place) => [place.placeKey, place.viewCount, place.isRegistered]))}
      heightClassName="h-64"
      createConfiguration={(colors): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: places.map((place) => place.displayName),
          datasets: [{ label: "조회수", data: places.map((place) => place.viewCount), backgroundColor: places.map((place) => (place.isRegistered ? colors.neutral : colors.accent)), borderRadius: BAR_RADIUS }],
        },
        options: {
          indexAxis: "y",
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { ...toAxisOptions(colors), beginAtZero: true }, y: { ...toAxisOptions(colors), grid: { display: false } } },
        },
      })}
    />
  );
}
