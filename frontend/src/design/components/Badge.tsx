import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "outline";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  title?: string;
}

// outline: 비어 있음(없는 언어판 등) 표시용 점선
const classNameByTone: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-text-muted border-transparent",
  accent: "bg-accent-soft text-accent border-transparent",
  success: "bg-success-soft text-success border-transparent",
  warning: "bg-warning-soft text-warning border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  outline: "bg-transparent text-text-subtle border-dashed border-border-strong",
};

/** 배지: 상태·분류 한 단어 표시 */
export function Badge({ tone = "neutral", children, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        classNameByTone[tone],
      )}
    >
      {children}
    </span>
  );
}
