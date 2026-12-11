import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";
import { Icon, type IconName } from "./Icon";

// neutral 분류·보조, ink 강조 없는 진한 선, verified 공식 확인(초록), alert 주의(주홍 선),
// alertSolid 가장 강한 단계(주홍 면), outline 비어 있음·예시 값(점선),
// orange 확인·후보(주황 계열), purple 번역(보라 계열), muted 오래됨(회색 면)
export type BadgeTone =
  | "neutral"
  | "ink"
  | "verified"
  | "alert"
  | "alertSolid"
  | "outline"
  | "orange"
  | "purple"
  | "muted";

interface BadgeProps {
  tone?: BadgeTone;
  // 글자 앞 작은 아이콘 (없으면 글자만)
  iconName?: IconName;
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
  orange: "border-caution/60 bg-caution/10 text-text",
  purple: "border-tag-purple/50 bg-tag-purple/10 text-tag-purple",
  muted: "border-border bg-surface-strong text-text-muted",
};

// 글자와 아이콘 색이 다른 톤의 아이콘 색 (나머지는 글자색을 따름)
const iconClassNameByTone: Partial<Record<BadgeTone, string>> = {
  orange: "text-caution",
};

/** 배지: 상태·분류 한 단어 (1px 선 작은 칩, 톤에 따라 옅은 색 면, 선택 아이콘) */
export function Badge({ tone = "neutral", iconName, children, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={joinClassNames(
        "inline-flex items-center gap-1 rounded-full border px-2 py-px text-xs font-semibold whitespace-nowrap",
        classNameByTone[tone],
      )}
    >
      {iconName !== undefined && (
        <Icon name={iconName} className={joinClassNames("size-3.5", iconClassNameByTone[tone])} />
      )}
      {children}
    </span>
  );
}
