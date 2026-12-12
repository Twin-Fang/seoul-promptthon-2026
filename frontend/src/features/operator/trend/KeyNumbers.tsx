"use client";

import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import type { OperatorView } from "../operatorNavigation";
import type { TrendKeyNumbers } from "./trendSummary";

interface KeyNumbersProps {
  keyNumbers: TrendKeyNumbers;
  onViewSelected: (view: OperatorView) => void;
}

/** 힌트: "급상승 3 · 새로 등장 5" (아직 못 불러왔으면 설명 글) */
function toTrendingAreaHint(keyNumbers: TrendKeyNumbers): string {
  if (keyNumbers.risingAreaCount === null || keyNumbers.newlyAppearedAreaCount === null) return "급상승 · 새로 등장";
  return `급상승 ${keyNumbers.risingAreaCount} · 새로 등장 ${keyNumbers.newlyAppearedAreaCount}`;
}

/** 핵심 숫자 4개: 분석한 쇼츠, 지금 할 일(할 일로), 뜨는 지역(급상승+새로 등장, 지역 분석으로), 비짓서울에 없는 곳 */
export function KeyNumbers({ keyNumbers, onViewSelected }: KeyNumbersProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumberCard label="분석한 쇼츠" iconName="video" tone="teal" value={keyNumbers.videoCount} hint="게시일 기준 · 최근 3개월" />
      <KeyNumberCard
        label="지금 할 일"
        iconName="checkSquare"
        tone="accent"
        value={keyNumbers.todoCount}
        hint="새로 만들기·번역·갱신·장소 확인"
        onSelected={() => onViewSelected("todo")}
      />
      <KeyNumberCard
        label="뜨는 지역"
        iconName="trendingUp"
        tone="orange"
        value={keyNumbers.trendingAreaCount}
        hint={toTrendingAreaHint(keyNumbers)}
        onSelected={() => onViewSelected("areas")}
      />
      <KeyNumberCard
        label="비짓서울 미등록 장소"
        iconName="landmark"
        tone="purple"
        value={keyNumbers.missingFromVisitSeoulCount}
        hint="영상에는 나왔지만 안내가 없는 곳"
      />
    </div>
  );
}
