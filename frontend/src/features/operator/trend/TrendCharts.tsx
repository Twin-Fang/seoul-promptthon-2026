"use client";

import type { ChartConfiguration, Plugin } from "chart.js";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { toLanguageColor } from "@/core/languageColors";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import { readClassBackgroundColor } from "@/design/charts/readChartColors";
import { toAxisOptions } from "../chartAxisOptions";
import { toLanguageShareLabel } from "./trendLabels";
import { OTHER_LANGUAGE, TREND_LANGUAGES, collectUniqueVideos, toWeeklyVideoSeries } from "./trendData";

// 막대: 최대 두께, 칸 사이 틈(면 색 테두리), 모서리
const MAXIMUM_BAR_THICKNESS = 36;
const SEGMENT_GAP_WIDTH = 1;
const BAR_RADIUS = 4;
// 세로 눈금 수, 막대 위 합계와 막대 사이 간격·위쪽 여백
const MAXIMUM_TICK_COUNT = 4;
const TOTAL_LABEL_GAP = 6;
const TOTAL_LABEL_PADDING = 20;
// 범례 점 크기와 항목 사이 간격 (글자보다 작게)
const LEGEND_POINT_SIZE = 6;
const LEGEND_ITEM_PADDING = 16;

const languageSeriesOrder = [...TREND_LANGUAGES, OTHER_LANGUAGE];

/** 언어 코드 > 선 색 (표·상세와 같은 언어 색) */
function languageColor(language: string): string {
  return readClassBackgroundColor(toLanguageColor(language).backgroundClassName);
}

/** 막대 위 주별 합계 글자 (0인 주는 적지 않음) */
function createTotalLabelPlugin(weeklyTotals: number[], textColor: string): Plugin<"bar"> {
  return {
    id: "weeklyTotalLabel",
    afterDatasetsDraw: ({ ctx, scales }) => {
      ctx.save();
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.font = `600 ${getComputedStyle(ctx.canvas).font}`;
      weeklyTotals.forEach((total, weekIndex) => {
        if (total > 0) ctx.fillText(String(total), scales.x.getPixelForValue(weekIndex), scales.y.getPixelForValue(total) - TOTAL_LABEL_GAP);
      });
      ctx.restore();
    },
  };
}

/** 주간 쇼츠 영상 수 추이: 언어별 누적 막대, 막대 위에 주 합계 */
export function WeeklyVideoChart({ todos }: { todos: OperatorTodos }) {
  const series = toWeeklyVideoSeries(collectUniqueVideos(todos), todos.periodEnd);
  // 기간 전체가 0인 언어는 선과 범례에서 뺌
  const visibleLanguages = languageSeriesOrder.filter((language) => series.countsByLanguage[language].some((count) => count > 0));
  const weeklyTotals = series.weekStarts.map((_, weekIndex) =>
    visibleLanguages.reduce((total, language) => total + series.countsByLanguage[language][weekIndex], 0),
  );
  return (
    <ChartCanvas
      ariaLabel="주별 쇼츠 영상 수를 언어별로 쌓아 보여 주는 막대그래프"
      dependencyKey={JSON.stringify(series)}
      heightClassName="h-64"
      createConfiguration={(colors): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: series.weekStarts.map((weekStart) => weekStart.slice(5).replace("-", ".")),
          datasets: visibleLanguages.map((language) => ({
            label: toLanguageShareLabel(language),
            data: series.countsByLanguage[language],
            backgroundColor: languageColor(language),
            borderColor: colors.surface,
            borderWidth: SEGMENT_GAP_WIDTH,
            borderRadius: BAR_RADIUS,
            borderSkipped: false,
            maxBarThickness: MAXIMUM_BAR_THICKNESS,
          })),
        },
        options: {
          maintainAspectRatio: false,
          layout: { padding: { top: TOTAL_LABEL_PADDING } },
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { align: "start", labels: { color: colors.mutedText, usePointStyle: true, boxWidth: LEGEND_POINT_SIZE, boxHeight: LEGEND_POINT_SIZE, padding: LEGEND_ITEM_PADDING } } },
          scales: {
            x: { ...toAxisOptions(colors), stacked: true, grid: { display: false } },
            y: { ...toAxisOptions(colors), stacked: true, beginAtZero: true, ticks: { ...toAxisOptions(colors).ticks, precision: 0, maxTicksLimit: MAXIMUM_TICK_COUNT } },
          },
        },
        plugins: [createTotalLabelPlugin(weeklyTotals, colors.ink)],
      })}
    />
  );
}
