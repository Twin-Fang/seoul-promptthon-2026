import type { ReactNode } from "react";
import { PlaceStamp } from "./PlaceStamp";

interface EmptyStateProps {
  title: string;
  description: string;
  // 다음 행동 버튼 자리
  action?: ReactNode;
}

/** 빈 상태: 아직 찍지 않은 도장 자리(옅은 점선 원) + 이유와 다음 행동 */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-6 py-4 sm:flex-row sm:items-center">
      <PlaceStamp tone="blank" size="small" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="font-display text-title text-text">{title}</p>
        <p className="max-w-prose text-base text-text-muted">{description}</p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
