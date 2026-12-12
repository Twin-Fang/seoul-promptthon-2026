"use client";

import { OperatorCategoryLabel } from "../OperatorCategoryLabel";
import type { OperatorTodos, TrendArea } from "@/api/seoulitOperatorApiTypes";
import { Badge } from "@/design/components/Badge";
import { AreaCategoryBars } from "./AreaCategoryBars";
import { AreaPlaceList } from "./AreaPlaceList";
import { AreaTrendLine } from "./AreaTrendLine";
import { filterPlacesByCategory, findAreaTodoEntries, isNewlyAppearedForRanking, type AreaTodoEntry } from "./areaDisplay";
import { NEWLY_APPEARED_LABEL, toAreaChange, toPeriodChangeText } from "./areaGrowth";

interface AreaDetailPanelProps {
  area: TrendArea;
  categoryNames: string[];
  // 고른 분류 (null 이면 전체)
  categoryName: string | null;
  onCategorySelected: (categoryName: string | null) => void;
  // 할 일을 아직 못 불러왔으면 null
  todos: OperatorTodos | null;
  onTodoSelected: (entry: AreaTodoEntry) => void;
}

function StatCell({ label, children, isHighlighted }: { label: string; children: React.ReactNode; isHighlighted?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-notice border border-border px-4 py-3">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className={isHighlighted ? "text-lg leading-snug font-extrabold text-accent-text tabular-nums break-keep" : "text-lg leading-snug font-extrabold text-text tabular-nums break-keep"}>
        {children}
      </dd>
    </div>
  );
}

/** 고른 지역: 이름·급상승, 4주 대비 숫자, 주별 선 그래프, 분류별 막대, 대표 장소, 할 일 요약 */
export function AreaDetailPanel({ area, categoryNames, categoryName, onCategorySelected, todos, onTodoSelected }: AreaDetailPanelProps) {
  const places = filterPlacesByCategory(area.places, categoryName);
  const todoCount = todos === null ? null : findAreaTodoEntries(todos, area.placeKeys).length;
  return (
    <aside aria-label={`${area.name} 상세`} className="@container flex min-w-0 flex-col gap-6 rounded-notice border border-border bg-surface p-6">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="text-title font-extrabold text-text">{area.name}</h2>
          {area.isRising && <Badge tone="alertSolid">급상승</Badge>}
          {isNewlyAppearedForRanking(area) && <Badge tone="neutral">{NEWLY_APPEARED_LABEL}</Badge>}
        </div>
        <p className="text-sm text-text-muted">
          최근 8주 쇼츠 {area.videoCount}개
        </p>
        <p className="text-sm font-bold text-text">{toPeriodChangeText(area)}</p>
      </header>
      <dl className="grid grid-cols-3 gap-3">
        <StatCell label="이전 4주 대비" isHighlighted={area.isRising}>
          {toAreaChange(area).label}
        </StatCell>
        <StatCell label="최근 4주">{area.recentVideoCount}개</StatCell>
        <StatCell label="이전 4주">{area.previousVideoCount}개</StatCell>
      </dl>
      <div className="grid gap-6 @xl:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-2">
          <h3 className="text-sm font-extrabold text-text">주별 쇼츠 수</h3>
          <AreaTrendLine weeklyVideoCounts={area.weeklyVideoCounts} areaName={area.name} />
        </section>
        <section className="flex min-w-0 flex-col gap-2">
          <h3 className="text-sm font-extrabold text-text">분류별 쇼츠 · 누르면 지도에도 반영</h3>
          <AreaCategoryBars area={area} categoryNames={categoryNames} categoryName={categoryName} onCategorySelected={onCategorySelected} />
        </section>
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-extrabold text-text">대표 장소 {categoryName === null ? "(전체)" : <OperatorCategoryLabel category={categoryName} />}</h3>
        {/* 지역·분류를 바꾸면 펼친 목록을 처음 개수로 되돌림 */}
        <AreaPlaceList key={`${area.name}:${categoryName ?? ""}`} places={places} todos={todos} onTodoSelected={onTodoSelected} />
      </section>
      <p className="text-center text-sm text-text-muted">
        {todoCount === null ? "할 일을 불러오는 중입니다" : `이 지역의 할 일 ${todoCount}건`}
      </p>
    </aside>
  );
}
