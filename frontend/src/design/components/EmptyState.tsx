import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  // 다음 행동 버튼 자리
  action?: ReactNode;
}

/** 빈 상태: 데이터가 없을 때 이유와 다음 행동 */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong px-6 py-14 text-center">
      <p className="text-lg font-bold text-text">{title}</p>
      <p className="max-w-xl text-sm text-text-muted">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
