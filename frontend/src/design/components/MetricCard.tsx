import type { ReactNode } from "react";
import { CountUpNumber } from "./CountUpNumber";

interface MetricCardProps {
  label: string;
  // 숫자면 올라가는 움직임, 글자면 그대로
  value: number | string;
  formatValue?: (value: number) => string;
  // 숫자 옆 작은 칩 (증감·가정 표시 등)
  trailingBadge?: ReactNode;
  // 값 아래 보조 설명
  hint?: string;
}

const formatAsInteger = (value: number) =>
  Math.round(value).toLocaleString("en-US");

/** 지표: 위 잉크 선 + 작은 대문자 라벨 + 큰 명조 숫자 + 보조 설명 (상자 없음) */
export function MetricCard({
  label,
  value,
  formatValue = formatAsInteger,
  trailingBadge,
  hint,
}: MetricCardProps) {
  return (
    <div className="border-t border-text pt-3 pb-1">
      <p className="label-caps">{label}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <p className="font-display text-title font-semibold break-words text-text">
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
