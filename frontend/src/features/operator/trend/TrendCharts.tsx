"use client";

import type { ReactNode } from "react";
import type { ChartConfiguration } from "chart.js";
import type {
  OperatorAreas,
  OperatorTodos,
  OperatorUpdates,
} from "@/api/seoulitOperatorApiTypes";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import type { ChartColors } from "@/design/charts/readChartColors";
import { toLanguageShareLabel } from "./trendLabels";
import {
  OTHER_LANGUAGE,
  collectUniqueVideos,
  toDailyUpdateCounts,
  toLanguageShare,
  toTopPlacesByViews,
  toWeeklyVideoSeries,
} from "./trendData";

// 상위 장소 그래프에 그리는 장소 수, 지역 비교에 그리는 지역 수
const TOP_PLACE_COUNT = 8;
const AREA_COMPARE_COUNT = 8;
// 막대·선 모서리와 선 굵기
const BAR_RADIUS = 3;
const LINE_WIDTH = 2;
// 쌓은 막대의 최대 굵기 (날짜가 적어도 뚱뚱해지지 않게)
const MAXIMUM_STACKED_BAR_THICKNESS = 40;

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

function languageColor(colors: ChartColors, language: string): string {
  return (
    { en: colors.ink, ja: colors.accent, zh: colors.verified, [OTHER_LANGUAGE]: colors.neutral }[
      language
    ] ?? colors.neutral
  );
}

/** 주간 쇼츠 영상 수 추이: 언어별 선 */
export function WeeklyVideoChart({ todos }: { todos: OperatorTodos }) {
  const series = toWeeklyVideoSeries(collectUniqueVideos(todos), todos.periodEnd);
  return (
    <ChartCanvas
      ariaLabel="주별 쇼츠 영상 수를 언어별로 보여 주는 선 그래프"
      dependencyKey={JSON.stringify(series)}
      heightClassName="h-72"
      createConfiguration={(colors): ChartConfiguration<"line"> => ({
        type: "line",
        data: {
          labels: series.weekStarts.map((weekStart) => weekStart.slice(5).replace("-", ".")),
          datasets: languageSeriesOrder.map((language) => ({
            label: toLanguageShareLabel(language),
            data: series.countsByLanguage[language],
            borderColor: languageColor(colors, language),
            backgroundColor: languageColor(colors, language),
            borderWidth: LINE_WIDTH,
            tension: 0,
            pointRadius: 2,
          })),
        },
        options: {
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { labels: { color: colors.mutedText, usePointStyle: true, boxWidth: 8 } } },
          scales: {
            x: { ...toAxisOptions(colors), grid: { display: false } },
            y: { ...toAxisOptions(colors), beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
          },
        },
      })}
    />
  );
}

/** 언어별 영상 비중: 도넛 */
export function LanguageShareChart({ todos }: { todos: OperatorTodos }) {
  const share = toLanguageShare(todos);
  return (
    <ChartCanvas
      ariaLabel="영상 언어별 비중을 보여 주는 도넛 그래프"
      dependencyKey={JSON.stringify(share)}
      heightClassName="h-72"
      createConfiguration={(colors): ChartConfiguration<"doughnut"> => ({
        type: "doughnut",
        data: {
          labels: share.map((entry) => toLanguageShareLabel(entry.language)),
          datasets: [
            {
              data: share.map((entry) => entry.videoCount),
              backgroundColor: [colors.ink, colors.accent, colors.verified, colors.accentSoft, colors.neutral],
              borderColor: colors.surface,
              borderWidth: 3,
            },
          ],
        },
        options: {
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: { legend: { position: "right", labels: { color: colors.mutedText, usePointStyle: true, boxWidth: 8 } } },
        },
      })}
    />
  );
}

/** 지역별 쇼츠 비율 대 방문율: 가로 막대 짝 비교 (배수 높은 순) */
export function AreaCompareChart({ areas }: { areas: OperatorAreas }) {
  const compared = areas.areas.filter((area) => area.videoCount >= 1).slice(0, AREA_COMPARE_COUNT);
  return (
    <ChartCanvas
      ariaLabel="지역별 쇼츠 비율과 실태조사 방문율을 비교하는 가로 막대 그래프"
      dependencyKey={JSON.stringify(compared.map((area) => [area.name, area.shortsRate, area.visitRate, area.isRising]))}
      heightClassName="h-72"
      createConfiguration={(colors): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: compared.map((area) => `${area.name}${area.isRising ? " ▲" : ""}`),
          datasets: [
            { label: "쇼츠 비율(%)", data: compared.map((area) => area.shortsRate), backgroundColor: compared.map((area) => (area.isRising ? colors.accent : colors.ink)), borderRadius: BAR_RADIUS },
            { label: "방문율(%)", data: compared.map((area) => area.visitRate), backgroundColor: colors.neutral, borderRadius: BAR_RADIUS },
          ],
        },
        options: {
          indexAxis: "y",
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: colors.mutedText, usePointStyle: true, boxWidth: 8 } } },
          scales: { x: { ...toAxisOptions(colors), beginAtZero: true }, y: { ...toAxisOptions(colors), grid: { display: false } } },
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
      heightClassName="h-72"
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

/** 비짓서울 새 소식 일별: 등록·수정·삭제 쌓은 막대 */
export function NewsDailyChart({ updates }: { updates: OperatorUpdates }) {
  const daily = toDailyUpdateCounts(updates);
  return (
    <ChartCanvas
      ariaLabel="날짜별 비짓서울 등록·수정·삭제 건수를 보여 주는 쌓은 막대 그래프"
      dependencyKey={JSON.stringify(daily)}
      heightClassName="h-72"
      createConfiguration={(colors): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: daily.dates.map((date) => date.slice(5).replace("-", ".")),
          datasets: [
            { label: "등록", data: daily.publishCounts, backgroundColor: colors.verified, maxBarThickness: MAXIMUM_STACKED_BAR_THICKNESS },
            { label: "수정", data: daily.updateCounts, backgroundColor: colors.neutral, maxBarThickness: MAXIMUM_STACKED_BAR_THICKNESS },
            { label: "삭제", data: daily.unpublishCounts, backgroundColor: colors.accent, maxBarThickness: MAXIMUM_STACKED_BAR_THICKNESS },
          ],
        },
        options: {
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: colors.mutedText, usePointStyle: true, boxWidth: 8 } } },
          scales: {
            x: { ...toAxisOptions(colors), stacked: true, grid: { display: false } },
            y: { ...toAxisOptions(colors), stacked: true, beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0 } },
          },
        },
      })}
    />
  );
}
