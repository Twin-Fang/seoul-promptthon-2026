import { formatPercent } from "@/core/seoulitFormatters";
import { joinClassNames } from "../joinClassNames";

export interface DonutChartSlice {
  sliceKey: string;
  label: string;
  count: number;
  // 전체 중 비율 (0~1)
  ratio: number;
  // 조각 색: SVG 선 색 클래스 (예: stroke-verified)
  strokeClassName: string;
  // 범례 점 색: 같은 색의 바탕 클래스 (예: bg-verified)
  backgroundClassName: string;
}

interface DonutChartProps {
  chartLabel: string;
  slices: DonutChartSlice[];
  // 가운데 글자: 큰 값 + 작은 이름
  centerValueText: string;
  centerLabel: string;
}

const CHART_SIZE = 120;
const STROKE_WIDTH = 18;
const RADIUS = (CHART_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// 조각 사이 틈 (선 길이)
const SLICE_GAP = 2;

/** 도넛 그래프: 왼쪽 도넛(가운데 합계) + 오른쪽 범례(이름·개수·비율), 조각 순서는 받은 순서 */
export function DonutChart({ chartLabel, slices, centerValueText, centerLabel }: DonutChartProps) {
  // 조각 시작 위치: 앞 조각들의 비율 합
  const startRatios = slices.map((_, sliceIndex) => slices.slice(0, sliceIndex).reduce((sum, previous) => sum + previous.ratio, 0));
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative shrink-0" style={{ width: CHART_SIZE, height: CHART_SIZE }}>
        <svg role="img" aria-label={chartLabel} viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`} className="-rotate-90">
          <circle cx={CHART_SIZE / 2} cy={CHART_SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE_WIDTH} className="stroke-surface-strong" />
          {slices.map((slice, sliceIndex) => {
            const sliceLength = Math.max(slice.ratio * CIRCUMFERENCE - SLICE_GAP, 0);
            const offset = -startRatios[sliceIndex] * CIRCUMFERENCE;
            return (
              <circle
                key={slice.sliceKey}
                cx={CHART_SIZE / 2}
                cy={CHART_SIZE / 2}
                r={RADIUS}
                fill="none"
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={`${sliceLength} ${CIRCUMFERENCE}`}
                strokeDashoffset={offset}
                className={slice.strokeClassName}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <b className="text-lg leading-none tabular-nums">{centerValueText}</b>
          <span className="mt-1 text-[0.6875rem] text-text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="flex min-w-40 flex-1 flex-col gap-1.5 text-sm">
        {slices.map((slice) => (
          <li key={slice.sliceKey} className="flex items-center gap-2">
            <span aria-hidden className={joinClassNames("size-2 shrink-0 rounded-full", slice.backgroundClassName)} />
            <span className="min-w-0 flex-1 truncate">{slice.label}</span>
            <b className="tabular-nums">{slice.count}</b>
            <span className="w-10 text-right text-text-muted tabular-nums">{formatPercent(slice.ratio)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
