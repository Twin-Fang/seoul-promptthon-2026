import { joinClassNames } from "../joinClassNames";
import { Icon, type IconName } from "./Icon";

// verified 일치(초록 체크), missing 찾지 못함(주홍 가위표), review 검수 필요(점선 물음표)
export type StatusSealTone = "verified" | "missing" | "review";

interface StatusSealProps {
  tone: StatusSealTone;
  // 인장 옆 한 단어
  label: string;
  title?: string;
}

const displayByTone: Record<
  StatusSealTone,
  { iconName: IconName; className: string; ringClassName: string }
> = {
  verified: {
    iconName: "check",
    className: "text-verified",
    ringClassName: "border-verified",
  },
  missing: {
    iconName: "close",
    className: "text-accent-text",
    ringClassName: "border-accent-text",
  },
  review: {
    iconName: "question",
    className: "text-text-muted",
    ringClassName: "border-dashed border-border-strong",
  },
};

/** 상태 인장: 작은 원 도장(살짝 기울임) + 한 단어 (표 칸의 상태 표시) */
export function StatusSeal({ tone, label, title }: StatusSealProps) {
  const display = displayByTone[tone];
  return (
    <span
      title={title}
      className={joinClassNames(
        "inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap",
        display.className,
      )}
    >
      <span
        aria-hidden
        className={joinClassNames(
          "flex size-5 shrink-0 -rotate-12 items-center justify-center rounded-full border-2",
          display.ringClassName,
        )}
      >
        <Icon name={display.iconName} className="size-3" />
      </span>
      {label}
    </span>
  );
}
