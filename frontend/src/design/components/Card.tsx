import type { CSSProperties, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// plain 흰 면, bordered 실선(촘촘한 데이터), mint·lavender·muted 색 면 구획
export type CardTone = "plain" | "bordered" | "mint" | "lavender" | "muted";

interface CardProps {
  children: ReactNode;
  tone?: CardTone;
  // 앵커 이동용 id
  id?: string;
  // 나타나는 순서 (0부터, 목록 카드가 차례로 등장), 없으면 등장 효과 없음
  entranceOrder?: number;
  className?: string;
}

const classNameByTone: Record<CardTone, string> = {
  plain: "bg-surface",
  bordered: "bg-surface border border-border",
  mint: "bg-mint",
  lavender: "bg-lavender-soft",
  muted: "bg-surface-muted",
};

/** 카드: 담는 면 (반경 6, 그림자 없음, 면 색으로 구획) */
export function Card({
  children,
  tone = "plain",
  id,
  entranceOrder,
  className,
}: CardProps) {
  return (
    <div
      id={id}
      style={
        entranceOrder === undefined
          ? undefined
          : ({ "--seoulit-stagger-order": entranceOrder } as CSSProperties)
      }
      className={joinClassNames(
        "rounded-sm p-5 sm:p-8",
        classNameByTone[tone],
        entranceOrder !== undefined && "seoulit-stagger animate-rise",
        className,
      )}
    >
      {children}
    </div>
  );
}
