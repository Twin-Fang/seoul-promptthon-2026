import type { ReactNode } from "react";
import { CountUpNumber } from "./CountUpNumber";

interface MetricCardProps {
  label: string;
  // 숫자면 올라가는 움직임, 글자면 그대로
  value: number | string;
  formatValue?: (value: number) => string;
  // 숫자 옆 작은 알약 (증감·가정 표시 등)
  trailingBadge?: ReactNode;
  // 값 아래 보조 설명
  hint?: string;
}

const formatAsInteger = (value: number) =>
  Math.round(value).toLocaleString("en-US");

/** 지표 카드: 작은 파란 라벨 + 큰 잉크 숫자(28/600) + 보조 설명 (촘촘한 데이터라 1px 테두리) */
export function MetricCard({
  label,
  value,
  formatValue = formatAsInteger,
  trailingBadge,
  hint,
}: MetricCardProps) {
  return (
    <div className="rounded-sm border border-border bg-surface px-4 py-3.5">
      <p className="text-sm font-semibold text-link">{label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <p className="text-title font-semibold break-words text-text">
          {typeof value === "number" ? (
            <CountUpNumber value={value} formatValue={formatValue} />
          ) : (
            value
          )}
        </p>
        {trailingBadge}
      </div>
      {hint && <p className="mt-1 text-xs text-text-muted">{hint}</p>}
    </div>
  );
}
