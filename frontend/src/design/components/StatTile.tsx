interface StatTileProps {
  label: string;
  value: string;
  // 값 아래 보조 설명
  hint?: string;
}

/** 숫자 타일: 이름, 큰 값, 보조 설명 */
export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight break-words text-text tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-text-subtle">{hint}</p>}
    </div>
  );
}
