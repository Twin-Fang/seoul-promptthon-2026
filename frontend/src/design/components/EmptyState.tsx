import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { PlaceStamp } from "./PlaceStamp";

interface EmptyStateProps {
  title: string;
  description: string;
  // 다음 행동 버튼 자리
  action?: ReactNode;
  // 점선 원 안에 넣을 아이콘 (분홍 톤)
  iconName?: IconName;
}

/** 빈 상태: 아직 찍지 않은 도장 자리(옅은 점선 원) + 이유와 다음 행동 */
export function EmptyState({ title, description, action, iconName }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-6 py-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <PlaceStamp tone="blank" size="small" />
        {iconName && (
          <span className="absolute inset-0 flex items-center justify-center text-tag-pink">
            <Icon name={iconName} isFilled className="size-9" />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="font-display text-title text-text">{title}</p>
        <p className="max-w-prose text-base text-text-muted">{description}</p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
