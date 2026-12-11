import type { ReactNode } from "react";

interface ChartPanelProps {
  title: string;
  // 제목 옆에 밝히는 집계 기간 (화면마다 기간 기준이 다를 때, 예: 최근 3개월·이 주)
  periodLabel?: string;
  description: string;
  children: ReactNode;
}

/** 그래프 한 칸: 제목(+기간) + 읽는 법 한 줄 + 내용 (한눈에 보기·콘텐츠 분석 공통) */
export function ChartPanel({ title, periodLabel, description, children }: ChartPanelProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-notice border border-border bg-surface p-5">
      <div className="flex flex-col gap-0.5">
        <h2 className="flex flex-wrap items-baseline gap-x-2 text-base font-extrabold text-text">
          {title}
          {periodLabel !== undefined && (
            <span className="text-xs font-semibold text-text-muted">{periodLabel}</span>
          )}
        </h2>
        <p className="text-xs text-text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
