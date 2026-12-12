"use client";

import { AiSparkle } from "./AiSparkle";
import { CountUpNumber } from "./CountUpNumber";
import { Icon, type IconName } from "./Icon";
import { Reveal } from "./Reveal";
import { formatCount } from "@/core/seoulitFormatters";
import { joinClassNames } from "../joinClassNames";

// 아이콘 칸의 색 계열 (옅은 바탕 + 같은 계열 아이콘)
export type KeyNumberTone = "accent" | "teal" | "orange" | "purple" | "neutral";

const iconTileClassNameByTone: Record<KeyNumberTone, string> = {
  accent: "bg-accent/10 text-accent-text",
  teal: "bg-verified/10 text-verified",
  orange: "bg-caution/15 text-caution",
  purple: "bg-tag-purple/10 text-tag-purple",
  neutral: "bg-surface-strong text-text-muted",
};

interface KeyNumberCardProps {
  label: string;
  iconName: IconName;
  tone: KeyNumberTone;
  // AI 가 추정한 값이면 true (아이콘 자리에 움직이는 AI 별)
  isAiMark?: boolean;
  // 값이 없으면 null (화면에는 "-")
  value: number | null;
  // 숫자 > 표시 글자 (기본은 쉼표 숫자)
  formatValue?: (value: number) => string;
  // 값 아래 짧은 설명 (없으면 생략)
  hint?: string;
  // 있으면 카드 전체가 단추
  onSelected?: () => void;
  // 있으면 이 순서로 차례로 떠오름
  revealOrder?: number;
  // 할 일이 없는 0건 등 강조하지 않을 카드 (회색 아이콘 칸, 가는 회색 숫자)
  isMuted?: boolean;
}

const formatWholeCount = (count: number) => formatCount(Math.round(count));

const CARD_CLASS_NAME =
  "flex h-full w-full flex-col gap-3 rounded-notice border border-border bg-surface px-5 py-4 text-left";

/** 숫자 카드: 색 아이콘 칸 + 이름, 큰 숫자(올라가는 움직임), 짧은 힌트 (한눈에 보기·할 일·콘텐츠 분석 공통) */
export function KeyNumberCard({
  label,
  iconName,
  tone,
  isAiMark = false,
  value,
  formatValue = formatWholeCount,
  hint,
  onSelected,
  revealOrder,
  isMuted = false,
}: KeyNumberCardProps) {
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={joinClassNames(
            "grid size-9 shrink-0 place-items-center rounded-control",
            iconTileClassNameByTone[isMuted ? "neutral" : tone],
          )}
        >
          {isAiMark ? <AiSparkle size="sm" state="idle" /> : <Icon name={iconName} className="size-5" />}
        </span>
        <span
          className={joinClassNames(
            "min-w-0 flex-1 text-sm leading-snug font-semibold",
            isAiMark ? "seoulit-ai-gradient-text self-center" : "text-text-muted",
          )}
        >
          {label}
        </span>
        {onSelected !== undefined && (
          <Icon name="chevronRight" className="size-4 text-text-muted" />
        )}
      </span>
      {/* 이름 줄 길이가 달라도 숫자·힌트는 같은 높이에 정렬 */}
      <span className="mt-auto flex flex-col gap-1.5">
        <span className={joinClassNames("text-feature tabular-nums", isMuted ? "font-semibold text-text-muted" : "font-extrabold text-text")}>
          {value === null ? (
            "-"
          ) : (
            <CountUpNumber value={value} formatValue={formatValue} />
          )}
        </span>
        {hint !== undefined && <span className="text-xs text-text-muted">{hint}</span>}
      </span>
    </>
  );
  const card =
    onSelected === undefined ? (
      <div className={CARD_CLASS_NAME}>{body}</div>
    ) : (
      <button
        type="button"
        onClick={onSelected}
        className={joinClassNames(
          CARD_CLASS_NAME,
          "transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px",
        )}
      >
        {body}
      </button>
    );
  return revealOrder === undefined ? (
    card
  ) : (
    <Reveal order={revealOrder} className="h-full">
      {card}
    </Reveal>
  );
}
