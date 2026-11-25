import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  description?: string;
  // 오른쪽 버튼 자리
  action?: ReactNode;
}

/** 구역 머리글: 제목, 설명, 오른쪽 행동 */
export function SectionHeader({
  title,
  description,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-text">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-text-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
