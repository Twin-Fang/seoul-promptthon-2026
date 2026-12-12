import type { CSSProperties } from "react";
import type { TrendArea } from "@/api/seoulitOperatorApiTypes";
import { Badge } from "@/design/components/Badge";
import { joinClassNames } from "@/design/joinClassNames";
import { NEWLY_APPEARED_LABEL, isNewlyAppeared, toDeltaText } from "../areas/areaGrowth";

// 이 순위까지는 번호에 색을 입힘
const HIGHLIGHTED_RANK_COUNT = 3;

interface TrendingAreaRowProps {
  area: TrendArea;
  // 1부터 시작하는 순위
  rank: number;
  // 막대 길이 기준: 목록 안에서 최근 4주 영상이 가장 많은 값 (항목끼리 비교되게)
  highestRecentVideoCount: number;
  onSelected: (areaName: string) => void;
}

/** 뜨는 지역 한 줄: 이름 > 최근 4주 영상 수 > 변화 (새로 등장은 배지, 증가는 이전 > 최근 비교), 내용 높이만 차지 */
export function TrendingAreaRow({ area, rank, highestRecentVideoCount, onSelected }: TrendingAreaRowProps) {
  const isNew = isNewlyAppeared(area);
  const rankIndex = rank - 1;
  return (
    <button
      type="button"
      onClick={() => onSelected(area.name)}
      className="-mx-2 flex w-[calc(100%+1rem)] flex-col gap-1.5 rounded-control px-2 py-3 text-left transition-colors duration-(--seoulit-duration-fast) hover:bg-surface-muted"
    >
      <span className="flex items-start gap-3">
        <span
          className={joinClassNames(
            "grid size-5 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums",
            rankIndex < HIGHLIGHTED_RANK_COUNT ? "bg-accent/15 text-accent-text" : "text-text-muted",
          )}
        >
          {rank}
        </span>
        <span className="min-w-0 flex-1 text-sm font-bold break-keep text-text">{area.name}</span>
        {isNew ? (
          <Badge tone="alert">{NEWLY_APPEARED_LABEL}</Badge>
        ) : (
          <span className="text-sm font-bold whitespace-nowrap text-accent-text tabular-nums">{toDeltaText(area)}</span>
        )}
      </span>
      <span className="flex items-center gap-3 pl-8 text-xs text-text-muted tabular-nums">
        {isNew ? (
          <span>최근 4주 영상 {area.recentVideoCount}개</span>
        ) : (
          <>
            <ComparisonBar area={area} highestRecentVideoCount={highestRecentVideoCount} staggerOrder={rankIndex} />
            <span className="shrink-0">
              영상 {area.previousVideoCount} → {area.recentVideoCount}개
            </span>
          </>
        )}
      </span>
    </button>
  );
}

/** 이전 4주(회색) 위에 늘어난 만큼(주홍)을 이어 붙인 막대, 길이는 최근 4주 영상 수 기준 */
function ComparisonBar({ area, highestRecentVideoCount, staggerOrder }: { area: TrendArea; highestRecentVideoCount: number; staggerOrder: number }) {
  const toPercent = (count: number) => (count / Math.max(highestRecentVideoCount, 1)) * 100;
  return (
    <span aria-hidden className="flex h-2 min-w-0 flex-1">
      <span
        style={{ width: `${toPercent(area.recentVideoCount)}%`, "--seoulit-stagger-order": staggerOrder } as CSSProperties}
        className="seoulit-stagger flex h-full origin-left animate-grow-x"
      >
        <span style={{ flexGrow: area.previousVideoCount }} className="bg-border-strong" />
        <span style={{ flexGrow: Math.max(area.recentVideoCount - area.previousVideoCount, 0) }} className="bg-accent" />
      </span>
    </span>
  );
}
