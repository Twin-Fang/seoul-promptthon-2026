import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// neutral 분류·보조, ink 강조 없는 진한 선, verified 공식 확인(초록), alert 주의(주홍 선),
// alertSolid 가장 강한 단계(주홍 면), outline 비어 있음·예시 값(점선)
export type BadgeTone =
  | "neutral"
  | "ink"
  | "verified"
  | "alert"
  | "alertSolid"
  | "outline";

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  title?: string;
}

const classNameByTone: Record<BadgeTone, string> = {
  neutral: "border-border text-text-muted",
  ink: "border-text text-text",
  verified: "border-verified text-verified",
  alert: "border-accent-text text-accent-text",
  alertSolid: "border-accent bg-accent text-on-accent",
  outline: "border-dashed border-border-strong text-text-muted",
};

/** 배지: 상태·분류 한 단어 (1px 선 작은 칩, 색 면 없음) */
export function Badge({ tone = "neutral", children, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-full border px-2 py-px text-xs font-semibold whitespace-nowrap",
        classNameByTone[tone],
      )}
    >
      {children}
    </span>
  );
}
