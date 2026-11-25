export interface ShareBarSegment {
  segmentKey: string;
  // 0~1 비율
  ratio: number;
  // 토큰 배경 클래스
  colorClassName: string;
  label: string;
}

interface ShareBarProps {
  segments: ShareBarSegment[];
}

/** 분포 막대: 비율 조각을 한 줄에 이어 표시 */
export function ShareBar({ segments }: ShareBarProps) {
  return (
    <div
      role="img"
      aria-label={segments.map((segment) => segment.label).join(", ")}
      className="flex h-1.5 w-full origin-left animate-grow-x overflow-hidden rounded-full bg-surface-muted"
    >
      {segments.map((segment) => (
        <div
          key={segment.segmentKey}
          title={segment.label}
          className={segment.colorClassName}
          style={{ width: `${Math.max(0, Math.min(1, segment.ratio)) * 100}%` }}
        />
      ))}
    </div>
  );
}
