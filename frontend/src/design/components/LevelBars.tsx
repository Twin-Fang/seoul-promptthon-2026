import type { CSSProperties } from "react";
import { joinClassNames } from "../joinClassNames";

export interface LevelBarItem {
  itemKey: string;
  // 막대 아래 눈금 글자 (시각 등)
  tickLabel: string;
  // 1(낮음) ~ maximumLevel(높음)
  level: number;
  // 도움말·보조 기술용 설명
  description: string;
  isHighlighted?: boolean;
}

interface LevelBarsProps {
  items: LevelBarItem[];
  maximumLevel: number;
  chartLabel: string;
}

/** 단계 막대 차트: 시간대별 단계(1~N)를 각진 세로 막대로, 아래에서 자람 (바닥 잉크 선) */
export function LevelBars({ items, maximumLevel, chartLabel }: LevelBarsProps) {
  return (
    <ol aria-label={chartLabel} className="flex items-end gap-1">
      {items.map((item, itemIndex) => (
        <li
          key={item.itemKey}
          title={item.description}
          className="flex min-w-0 flex-1 flex-col items-center gap-1"
        >
          <span className="flex h-12 w-full items-end border-b border-text">
            <span
              style={
                {
                  height: `${(Math.max(1, Math.min(maximumLevel, item.level)) / maximumLevel) * 100}%`,
                  "--seoulit-stagger-order": itemIndex,
                } as CSSProperties
              }
              className={joinClassNames(
                "seoulit-stagger w-full origin-bottom animate-grow-y",
                item.isHighlighted ? "bg-accent-hover" : "bg-accent",
              )}
            />
          </span>
          <span className="font-mono text-xs text-text-muted tabular-nums">
            {item.tickLabel}
          </span>
          <span className="sr-only">{item.description}</span>
        </li>
      ))}
    </ol>
  );
}
