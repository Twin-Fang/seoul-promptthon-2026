interface MeterBarProps {
  // 0~1 채움 비율
  fillRatio: number;
  label: string;
}

/** 막대 한 줄: 값의 상대 크기 표시 (각진 주홍 막대, 0에서 자람) */
export function MeterBar({ fillRatio, label }: MeterBarProps) {
  const clampedPercent = Math.max(0, Math.min(1, fillRatio)) * 100;
  return (
    <div
      role="img"
      aria-label={label}
      className="h-1.5 w-full overflow-hidden bg-border"
    >
      <div
        className="h-full origin-left animate-grow-x bg-accent"
        style={{ width: `${clampedPercent}%` }}
      />
    </div>
  );
}
