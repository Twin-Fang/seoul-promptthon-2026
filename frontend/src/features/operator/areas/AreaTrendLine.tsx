import { toLinePoints } from "./areaDisplay";

interface AreaTrendLineProps {
  // 오래된 주부터 8개
  weeklyVideoCounts: number[];
  areaName: string;
}

// 그래프 좌표 크기 (viewBox 단위, 화면 크기는 너비에 맞춤)
const CHART_WIDTH = 320;
// 여백: 최댓값 라벨(점 위 8 + 글자 높이)이 위쪽에서 잘리지 않게 넉넉히
const CHART_HEIGHT = 120;
const CHART_PADDING = 24;

/** 주별 쇼츠 수 선 그래프: 선이 그려지는 움직임(움직임 줄이기에서는 완성된 선), 점마다 값 */
export function AreaTrendLine({ weeklyVideoCounts, areaName }: AreaTrendLineProps) {
  const points = toLinePoints(weeklyVideoCounts, CHART_WIDTH, CHART_HEIGHT, CHART_PADDING);
  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");
  const summary = weeklyVideoCounts.join(", ");
  return (
    <div className="flex max-w-md flex-col gap-1">
      {/* 지역을 바꾸면 선이 처음부터 다시 그려짐 */}
      <svg
        key={areaName}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`${areaName} 주별 쇼츠 수 ${summary}`}
        className="w-full"
      >
        <line x1={CHART_PADDING} x2={CHART_WIDTH - CHART_PADDING} y1={CHART_HEIGHT - CHART_PADDING} y2={CHART_HEIGHT - CHART_PADDING} className="stroke-border" />
        <path
          d={linePath}
          pathLength={1}
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          className="animate-[seoulit-draw-line_var(--seoulit-duration-slow)_ease-out_both] stroke-accent"
        />
        {points.map((point, index) => (
          <g key={index} className="animate-fade">
            <circle cx={point.x} cy={point.y} r={3.5} className="fill-surface stroke-accent" strokeWidth={2} />
            <text x={point.x} y={point.y - 8} textAnchor="middle" className="fill-text-muted text-xs tabular-nums">
              {weeklyVideoCounts[index]}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-xs text-text-subtle">
        <span>8주 전</span>
        <span>이번 주</span>
      </div>
    </div>
  );
}
