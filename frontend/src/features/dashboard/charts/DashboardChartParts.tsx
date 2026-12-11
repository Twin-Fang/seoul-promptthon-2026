import type { ReactNode } from "react";
import type { ChartColors } from "@/design/charts/readChartColors";

// 막대 모서리 (rounded-notice 와 맞춘 작은 값)
export const BAR_RADIUS = 3;
export const LINE_WIDTH = 2;
// 막대 최대 굵기 (항목이 적어도 뚱뚱해지지 않게)
export const MAXIMUM_BAR_THICKNESS = 28;
// 퍼센트 축 상한
export const PERCENT_AXIS_MAXIMUM = 100;

interface DashboardChartPanelProps {
  title: string;
  // 읽는 법과 값의 출처 한 줄
  description: string;
  children: ReactNode;
}

/** 그래프 한 칸: 제목 + 읽는 법 한 줄 + 그래프 */
export function DashboardChartPanel({
  title,
  description,
  children,
}: DashboardChartPanelProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-notice border border-border bg-surface p-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-base font-extrabold text-text">{title}</h3>
        <p className="text-xs text-text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

/** 공통 축 설정 (눈금 글자색, 격자색) */
export function toAxisOptions(colors: ChartColors) {
  return {
    ticks: { color: colors.mutedText },
    grid: { color: colors.grid },
    border: { display: false },
  };
}

/** 범례 설정 (점 모양, 흐린 글자색) */
export function toLegendOptions(colors: ChartColors) {
  return { labels: { color: colors.mutedText, usePointStyle: true, boxWidth: 8 } };
}

/** 그래프 묶음 격자: 넓은 화면에서 2칸 */
export function ChartGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{children}</div>;
}
