interface MeterBarProps {
  // 0~1 채움 비율
  fillRatio: number;
  label: string;
}

/** 막대 한 줄: 값의 상대 크기 표시 (0에서 자람) */
export function MeterBar({ fillRatio, label }: MeterBarProps) {
  const clampedPercent = Math.max(0, Math.min(1, fillRatio)) * 100;
  return (
    <div
      role="img"
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div
        className="h-full origin-left animate-grow-x rounded-r-full bg-accent"
        style={{ width: `${clampedPercent}%` }}
      />
    </div>
  );
}
