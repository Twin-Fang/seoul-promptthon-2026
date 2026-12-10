import type { ReactNode } from "react";

interface MethodCardProps {
  icon: ReactNode;
  badge: string;
  description: string;
  // 카드 아래쪽 시연 그림
  children: ReactNode;
}

/** 찾는 방법 카드: 흰 알약 이름표 > 설명 > 시연 (아래는 서서히 사라짐) */
export function MethodCard({ icon, badge, description, children }: MethodCardProps) {
  return (
    <article className="flex h-full min-h-130 2xl:min-h-143 flex-col overflow-hidden rounded-hero bg-surface-muted transition-transform duration-(--seoulit-duration-slow) ease-spring hover:-translate-y-1.5">
      <div className="flex flex-col items-start gap-6 px-7 pt-10 sm:px-12 2xl:px-15 2xl:pt-15">
        <h3 className="flex items-center gap-2.5 rounded-full bg-surface px-6 py-3 text-lead font-semibold 2xl:text-title">
          <span className="text-brand">{icon}</span>
          {badge}
        </h3>
        <p className="text-title font-semibold tracking-tight whitespace-pre-line sm:text-feature">
          {description}
        </p>
      </div>
      <div className="mt-auto pt-10">{children}</div>
    </article>
  );
}
