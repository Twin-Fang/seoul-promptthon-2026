"use client";

import type { ChartConfiguration } from "chart.js";
import type { OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { toLanguageColor } from "@/core/languageColors";
import { ChartCanvas } from "@/design/charts/ChartCanvas";
import { readClassBackgroundColor } from "@/design/charts/readChartColors";
import { toAxisOptions } from "../chartAxisOptions";
import { toLanguageShareLabel } from "./trendLabels";
import { OTHER_LANGUAGE, TREND_LANGUAGES, collectUniqueVideos, toWeeklyVideoSeries } from "./trendData";

// 선 굵기
const LINE_WIDTH = 2;
// 범례 점 크기와 항목 사이 간격 (글자보다 작게)
const LEGEND_POINT_SIZE = 6;
const LEGEND_ITEM_PADDING = 16;

const languageSeriesOrder = [...TREND_LANGUAGES, OTHER_LANGUAGE];

/** 언어 코드 > 선 색 (표·상세와 같은 언어 색) */
function languageColor(language: string): string {
  return readClassBackgroundColor(toLanguageColor(language).backgroundClassName);
}

/** 주간 쇼츠 영상 수 추이: 언어별 선 */
export function WeeklyVideoChart({ todos }: { todos: OperatorTodos }) {
  const series = toWeeklyVideoSeries(collectUniqueVideos(todos), todos.periodEnd);
  // 기간 전체가 0인 언어는 선과 범례에서 뺌
  const visibleLanguages = languageSeriesOrder.filter((language) => series.countsByLanguage[language].some((count) => count > 0));
  return (
    <ChartCanvas
      ariaLabel="주별 쇼츠 영상 수를 언어별로 보여 주는 선 그래프"
      dependencyKey={JSON.stringify(series)}
      heightClassName="h-64"
      createConfiguration={(colors): ChartConfiguration<"line"> => ({
        type: "line",
        data: {
          labels: series.weekStarts.map((weekStart) => weekStart.slice(5).replace("-", ".")),
          datasets: visibleLanguages.map((language) => ({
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
