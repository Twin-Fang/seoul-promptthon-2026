import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

interface CardProps {
  children: ReactNode;
  // muted: 덜 강조된 면 (미확인 카드 등)
  isMuted?: boolean;
  className?: string;
}

/** 카드: 내용 묶음의 기본 면 */
export function Card({ children, isMuted = false, className }: CardProps) {
  return (
    <div
      className={joinClassNames(
        "rounded-lg border p-5 sm:p-6",
        isMuted
          ? "border-dashed border-border-strong bg-surface-muted"
          : "border-border bg-surface shadow-card",
        className,
      )}
    >
      {children}
    </div>
  );
}
