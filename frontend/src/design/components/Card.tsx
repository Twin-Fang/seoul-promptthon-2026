import type { CSSProperties, ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// plain 흰 종이 면, inverse 뒤집은 잉크 블록
export type CardTone = "plain" | "inverse";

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
  inverse: "bg-inverse text-on-inverse border border-inverse",
};

/** 카드: 담는 면 (반경 24, 테두리·그림자 없이 밝기 차로 구획) */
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
        "rounded-panel p-5 sm:p-8",
        classNameByTone[tone],
        entranceOrder !== undefined && "seoulit-stagger animate-rise",
        className,
      )}
    >
      {children}
    </div>
  );
}
