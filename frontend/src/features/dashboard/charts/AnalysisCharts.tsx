"use client";

import type { ChartConfiguration } from "chart.js";
import type { FoodCount, ThemeCount, TopPlace } from "@/api/seoulitApiTypes";
import type { SavedPlaceStatistics } from "@/api/seoulitSavedPlaceApiClient";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import { savedPlaceCategoryNames } from "../savedPlaceLabels";
import {
  toKeywordBars,
  toRecentDailySeries,
  toTopPlaceBars,
} from "../dashboardChartData";
import {
  BAR_RADIUS,
  DashboardChartPanel,
  MAXIMUM_BAR_THICKNESS,
  toAxisOptions,
  toLegendOptions,
} from "./DashboardChartParts";

/** 인기 장소 관심도 TOP: 가로 막대 (비짓서울 일치는 회색, 못 찾은 곳은 주홍) */
export function TopPlacesInterestChart({ topPlaces }: { topPlaces: readonly TopPlace[] }) {
  const bars = toTopPlaceBars(topPlaces);
  return (
    <DashboardChartPanel
      title="관심도 TOP 장소"
      description="관심점수(서버 계산) 순. 주홍은 비짓서울에서 찾지 못한 곳"
    >
      <ChartCanvas
        ariaLabel="관심점수가 높은 장소를 보여 주는 가로 막대 그래프"
        dependencyKey={JSON.stringify(bars)}
        heightClassName="h-80"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: bars.map((bar) => bar.displayName),
            datasets: [
              {
                label: "관심점수",
                data: bars.map((bar) => bar.interestScore),
                backgroundColor: bars.map((bar) =>
                  bar.isInVisitSeoul ? colors.neutral : colors.accent,
                ),
                borderRadius: BAR_RADIUS,
                maxBarThickness: MAXIMUM_BAR_THICKNESS,
              },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), beginAtZero: true },
              y: { ...toAxisOptions(colors), grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

interface KeywordChartProps {
  title: string;
  ariaLabel: string;
  keywordCounts: ReadonlyArray<ThemeCount | FoodCount> | undefined;
  // 도넛이면 비중, 막대면 순위
  kind: "bar" | "doughnut";
}

/** 주제·음식: 영상 수 기준 가로 막대 또는 도넛 (이름은 영상 글 표기 그대로) */
export function KeywordCountChart({
  title,
  ariaLabel,
  keywordCounts,
  kind,
}: KeywordChartProps) {
  const bars = toKeywordBars(keywordCounts);
  return (
    <DashboardChartPanel title={title} description="영상 글에서 뽑힌 항목을 영상 수로 센 값">
      {bars.length === 0 ? (
        <p className="text-sm text-text-muted">이 주 영상에서 뽑힌 항목이 없습니다</p>
      ) : kind === "doughnut" ? (
        <ChartCanvas
          ariaLabel={ariaLabel}
          dependencyKey={JSON.stringify(bars)}
          heightClassName="h-72"
          createConfiguration={(colors): ChartConfiguration<"doughnut"> => ({
            type: "doughnut",
            data: {
              labels: bars.map((bar) => bar.label),
              datasets: [
                {
                  data: bars.map((bar) => bar.count),
                  backgroundColor: [
                    colors.ink,
                    colors.accent,
                    colors.verified,
                    colors.accentSoft,
                    colors.neutral,
                    colors.mutedText,
                    colors.grid,
                  ],
                  borderColor: colors.surface,
                  borderWidth: 3,
                },
              ],
            },
            options: {
              maintainAspectRatio: false,
              cutout: "58%",
              plugins: { legend: { position: "right", ...toLegendOptions(colors) } },
            },
          })}
        />
      ) : (
        <ChartCanvas
          ariaLabel={ariaLabel}
          dependencyKey={JSON.stringify(bars)}
          heightClassName="h-72"
          createConfiguration={(colors): ChartConfiguration<"bar"> => ({
            type: "bar",
            data: {
              labels: bars.map((bar) => bar.label),
              datasets: [
                {
                  label: "영상 수",
                  data: bars.map((bar) => bar.count),
                  backgroundColor: colors.ink,
                  borderRadius: BAR_RADIUS,
                  maxBarThickness: MAXIMUM_BAR_THICKNESS,
                },
              ],
            },
            options: {
              indexAxis: "y",
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ...toAxisOptions(colors), beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
                y: { ...toAxisOptions(colors), grid: { display: false } },
              },
            },
          })}
        />
      )}
    </DashboardChartPanel>
  );
}

/** 하트 분류별: 가로 막대 (categoryCounts) */
export function SavedPlaceCategoryChart({ statistics }: { statistics: SavedPlaceStatistics }) {
  const bars = statistics.categoryCounts.map(({ category, count }) => ({
    label: savedPlaceCategoryNames[category],
    count,
  }));
  return (
    <DashboardChartPanel title="분류별 하트" description="선택한 기간·분류 안에서 하트 수">
      <ChartCanvas
        ariaLabel="분류별 하트 수를 보여 주는 가로 막대 그래프"
        dependencyKey={JSON.stringify(bars)}
        heightClassName="h-56"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: bars.map((bar) => bar.label),
            datasets: [
              {
                label: "하트",
                data: bars.map((bar) => bar.count),
                backgroundColor: colors.accent,
                borderRadius: BAR_RADIUS,
                maxBarThickness: MAXIMUM_BAR_THICKNESS,
              },
            ],
          },
          options: {
            indexAxis: "y",
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
              y: { ...toAxisOptions(colors), grid: { display: false } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}

/** 하트 날짜별: 최근 14일 막대 (dailyCounts) */
export function SavedPlaceDailyChart({ statistics }: { statistics: SavedPlaceStatistics }) {
  const series = toRecentDailySeries(statistics.dailyCounts);
  return (
    <DashboardChartPanel title="날짜별 하트" description="최근 14일, 하트가 있는 날짜만">
      <ChartCanvas
        ariaLabel="날짜별 하트 수를 보여 주는 막대 그래프"
        dependencyKey={JSON.stringify(series)}
        heightClassName="h-56"
        createConfiguration={(colors): ChartConfiguration<"bar"> => ({
          type: "bar",
          data: {
            labels: series.dates.map((date) => date.slice(5).replace("-", ".")),
            datasets: [
              {
                label: "하트",
                data: series.counts,
                backgroundColor: colors.ink,
                borderRadius: BAR_RADIUS,
                maxBarThickness: MAXIMUM_BAR_THICKNESS,
              },
            ],
          },
          options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ...toAxisOptions(colors), grid: { display: false } },
              y: { ...toAxisOptions(colors), beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
            },
          },
        })}
      />
    </DashboardChartPanel>
  );
}
