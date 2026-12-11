import type { ChartColors } from "@/design/charts/readChartColors";

/** 공통 축·범례 설정 (눈금 글자색, 격자색) */
export function toAxisOptions(colors: ChartColors) {
  return {
    ticks: { color: colors.mutedText },
    grid: { color: colors.grid },
    border: { display: false },
  };
}
