"use client";

import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import type { OperatorView } from "../operatorNavigation";
import type { TrendKeyNumbers } from "./trendSummary";

interface KeyNumbersProps {
  keyNumbers: TrendKeyNumbers;
  onViewSelected: (view: OperatorView) => void;
}

/** 핵심 숫자 4개: 분석한 쇼츠, 지금 할 일(할 일로), 급상승 지역(뜨는 지역으로), 비짓서울에 없는 곳 */
export function KeyNumbers({ keyNumbers, onViewSelected }: KeyNumbersProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumberCard label="분석한 쇼츠" iconName="video" tone="teal" value={keyNumbers.videoCount} hint="최근 3개월" />
      <KeyNumberCard
        label="지금 할 일"
        iconName="checkSquare"
        tone="accent"
        value={keyNumbers.todoCount}
        hint="새로 만들기·확인·번역·갱신"
        onSelected={() => onViewSelected("todo")}
      />
      <KeyNumberCard
        label="급상승 지역"
        iconName="trendingUp"
        tone="orange"
        value={keyNumbers.risingAreaCount}
        hint="이전 4주 대비 영상이 크게 늘어난 곳"
        onSelected={() => onViewSelected("areas")}
      />
      <KeyNumberCard
        label="비짓서울에 없는 곳"
        iconName="landmark"
        tone="purple"
        value={keyNumbers.missingFromVisitSeoulCount}
        hint="영상에는 나왔지만 안내가 없는 곳"
      />
    </div>
  );
}
