"use client";

import type { ReactNode } from "react";
import { formatCount } from "@/core/seoulitFormatters";
import { CountUpNumber } from "@/design/components/CountUpNumber";
import { Icon } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";
import type { TrendKeyNumbers } from "./trendSummary";

interface KeyNumberProps {
  label: string;
  // 값이 없으면 null (화면에는 "-")
  value: number | null;
  hint: string;
  // 있으면 카드 전체가 그 화면으로 가는 단추
  targetView?: OperatorView;
  onViewSelected: (view: OperatorView) => void;
}

const KEY_NUMBER_CLASS_NAME =
  "flex flex-col gap-1.5 rounded-notice border border-border bg-surface px-5 py-4 text-left";

function KeyNumber({ label, value, hint, targetView, onViewSelected }: KeyNumberProps) {
  const body: ReactNode = (
    <>
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-text-muted">
        {label}
        {targetView !== undefined && <Icon name="chevronRight" className="size-3.5" />}
      </span>
      <span className="text-metric font-extrabold text-text">
        {value === null ? "-" : <CountUpNumber value={value} formatValue={(shown) => formatCount(Math.round(shown))} />}
      </span>
      <span className="text-xs text-text-muted">{hint}</span>
    </>
  );
  if (targetView === undefined) {
    return <div className={KEY_NUMBER_CLASS_NAME}>{body}</div>;
  }
  return (
    <button
      type="button"
      onClick={() => onViewSelected(targetView)}
      className={`${KEY_NUMBER_CLASS_NAME} transition-[border-color,transform] duration-(--seoulit-duration-fast) hover:border-text active:translate-y-px`}
    >
      {body}
    </button>
  );
}

interface KeyNumbersProps {
  keyNumbers: TrendKeyNumbers;
  onViewSelected: (view: OperatorView) => void;
}

/** 핵심 숫자 4개: 분석한 쇼츠, 지금 할 일(할 일로), 급상승 지역(뜨는 지역으로), 비짓서울에 없는 곳 */
export function KeyNumbers({ keyNumbers, onViewSelected }: KeyNumbersProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumber label="분석한 쇼츠" value={keyNumbers.videoCount} hint="최근 3개월" onViewSelected={onViewSelected} />
      <KeyNumber label="지금 할 일" value={keyNumbers.todoCount} hint="새로 만들기·확인·번역·갱신" targetView="todo" onViewSelected={onViewSelected} />
      <KeyNumber label="급상승 지역" value={keyNumbers.risingAreaCount} hint="이전 4주 대비 영상이 크게 늘어난 곳" targetView="areas" onViewSelected={onViewSelected} />
      <KeyNumber label="비짓서울에 없는 곳" value={keyNumbers.missingFromVisitSeoulCount} hint="영상에는 나왔지만 안내가 없는 곳" onViewSelected={onViewSelected} />
    </div>
  );
}
