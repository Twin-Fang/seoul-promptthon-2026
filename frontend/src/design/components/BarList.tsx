import type { CSSProperties } from "react";
import { joinClassNames } from "../joinClassNames";

export interface BarListItem {
  itemKey: string;
  label: string;
  value: number;
  // 값 표시 글자 (없으면 숫자 그대로)
  valueText?: string;
  // 강조하지 않는 항목은 회색 막대
  isMuted?: boolean;
}

interface BarListProps {
  items: BarListItem[];
  chartLabel: string;
}

// 값이 0 이어도 막대 끝이 보이도록 두는 최소 폭 (%)
const MINIMUM_BAR_WIDTH_PERCENT = 2;

/** 가로 막대 목록: 주홍 막대(강조 안 함은 회색)가 0에서 자라고, 값은 막대 오른쪽 (고정폭 숫자) */
export function BarList({ items, chartLabel }: BarListProps) {
  const highestValue = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul aria-label={chartLabel} className="flex flex-col gap-2.5">
      {items.map((item, itemIndex) => (
        <li
          key={item.itemKey}
          className="grid grid-cols-[minmax(0,7rem)_1fr] items-center gap-3 text-sm"
        >
          <span className="truncate text-text" title={item.label}>
            {item.label}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden
              style={
                {
                  width: `${Math.max((item.value / highestValue) * 100, MINIMUM_BAR_WIDTH_PERCENT)}%`,
                  "--seoulit-stagger-order": itemIndex,
                } as CSSProperties
              }
              className={joinClassNames("seoulit-stagger h-3 origin-left animate-grow-x rounded-r-sm", item.isMuted ? "bg-border-strong" : "bg-accent")}
            />
            <span className="shrink-0 font-mono text-xs font-semibold text-text tabular-nums">
              {item.valueText ?? item.value}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
