import type { ReactNode } from "react";
import { joinClassNames } from "@/design/joinClassNames";
import { trackPointer } from "@/design/trackPointer";

interface MethodCardProps {
  icon: ReactNode;
  badge: string;
  description: string;
  // 시연을 카드 맨 아래에 붙일지 (아니면 설명 바로 아래)
  isDemoBottomAligned?: boolean;
  // 카드 아래쪽 시연 그림
  children: ReactNode;
}

/** 찾는 방법 카드: 흰 알약 이름표 > 설명 > 시연 (아래는 서서히 사라짐, 80/60/32 간격은 2xl) */
export function MethodCard({
  icon,
  badge,
  description,
  isDemoBottomAligned = true,
  children,
}: MethodCardProps) {
  return (
    <article
      onPointerMove={trackPointer}
      className="seoulit-spotlight group flex h-full min-h-130 2xl:min-h-143 flex-col overflow-hidden rounded-hero bg-surface-muted transition-all duration-(--seoulit-duration-slow) ease-spring hover:-translate-y-2 hover:shadow-float"
    >
      <div className="flex flex-col items-start gap-6 px-7 pt-10 sm:px-12 2xl:gap-8 2xl:px-15 2xl:pt-15">
        <h3 className="flex items-center gap-2 rounded-full bg-surface px-6 py-3 text-lead font-semibold 2xl:px-5.75 2xl:py-3.5 2xl:text-pill transition-transform duration-(--seoulit-duration-base) ease-spring group-hover:scale-105 group-hover:shadow-glow">
          <span className="text-brand transition-transform duration-(--seoulit-duration-slow) ease-spring group-hover:-rotate-12 group-hover:scale-125">
            {icon}
          </span>
          {badge}
        </h3>
        <p className="text-title font-semibold tracking-tight whitespace-pre-line sm:text-feature">
          {description}
        </p>
      </div>
      <div
        className={joinClassNames(
          "origin-bottom pt-10 transition-transform duration-(--seoulit-duration-slow) ease-spring group-hover:scale-[1.03]",
          isDemoBottomAligned ? "mt-auto" : "2xl:pt-9.75",
        )}
      >
        {children}
      </div>
    </article>
  );
}
