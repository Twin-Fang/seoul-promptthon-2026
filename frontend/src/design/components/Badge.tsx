import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export type BadgeTone =
  | "neutral"
  | "blue"
  | "orange"
  | "green"
  | "red"
  | "lavender"
  | "outline";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  title?: string;
}

// outline: 비어 있음(없는 언어판 등) 표시용 점선
const classNameByTone: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-text border-transparent",
  blue: "bg-badge-blue text-on-badge-blue border-transparent",
  orange: "bg-badge-orange text-on-badge-orange border-transparent",
  green: "bg-badge-green text-on-badge-green border-transparent",
  red: "bg-badge-red text-on-badge-red border-transparent",
  lavender: "bg-lavender-soft text-text border-transparent",
  outline: "bg-transparent text-text-muted border-dashed border-border-strong",
};

/** 배지: 상태·분류 한 단어 (작은 사각 칩) */
export function Badge({ tone = "neutral", children, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        classNameByTone[tone],
      )}
    >
      {children}
    </span>
  );
}
