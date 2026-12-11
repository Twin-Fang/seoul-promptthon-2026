"use client";

import { useMemo } from "react";
import type { OperatorTodos, TrendArea } from "@/api/seoulitOperatorApiTypes";
import { fetchOperatorFestivals } from "@/api/seoulitOperatorApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { Badge } from "@/design/components/Badge";
import { Icon } from "@/design/components/Icon";
import { MeterBar } from "@/design/components/MeterBar";
import { FestivalCard } from "../festivals/FestivalCard";
import { formatCompactViewCount } from "../todo/todoFormatters";
import { todoListLabelByKind } from "../todo/todoLabels";
import {
  findAreaTodoEntries,
  toMultipleText,
  toPercentText,
} from "./areaDisplay";

interface AreaDetailPanelProps {
  area: TrendArea;
  // 할 일을 아직 못 불러왔으면 null (그 구역은 "불러오는 중"으로 보여 줌)
  todos: OperatorTodos | null;
  onCloseRequested: () => void;
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3 first:pl-0">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className="text-lead font-extrabold tabular-nums text-text">{value}</dd>
    </div>
  );
}

/** 고른 지역의 상세: 쇼츠 비율·방문율·배수 + 비교 막대, 그 지역의 할 일, 주변 축제·행사 */
export function AreaDetailPanel({ area, todos, onCloseRequested }: AreaDetailPanelProps) {
  const festivalFetcher = useMemo(
    () => () => fetchOperatorFestivals({ areaName: area.name, source: null, page: 1 }),
    [area.name],
  );
  const festivalsResource = useRemoteResource(festivalFetcher);
  const festivals = festivalsResource.data;
  const todoEntries = todos === null ? [] : findAreaTodoEntries(todos, area.placeKeys);
  // 막대: 쇼츠 비율과 방문율을 같은 눈금(둘 중 큰 값)으로 비교
  const scaleMaximum = Math.max(area.shortsRate, area.visitRate, 1);

  return (
    <aside
      aria-label={`${area.name} 상세`}
      className="flex flex-col overflow-hidden rounded-notice border border-border bg-surface"
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-extrabold text-text">{area.name}</h2>
          {area.isRising && <Badge tone="alertSolid">떠오르는 곳</Badge>}
        </div>
        <button
          type="button"
          aria-label="상세 닫기"
          onClick={onCloseRequested}
          className="grid size-8 place-items-center rounded-control border border-border text-text hover:border-border-strong"
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="flex flex-col gap-5 px-5 py-4">
        <dl className="grid grid-cols-3 divide-x divide-border">
          <StatCell label="쇼츠 비율" value={toPercentText(area.shortsRate)} />
          <StatCell label="방문율" value={toPercentText(area.visitRate)} />
          <StatCell label="배수" value={toMultipleText(area.multiple)} />
        </dl>
        <div className="flex flex-col gap-1.5">
          <MeterBar fillRatio={area.shortsRate / scaleMaximum} label={`쇼츠 비율 ${toPercentText(area.shortsRate)}`} />
          <div className="h-1.5 bg-surface-strong" style={{ width: `${(area.visitRate / scaleMaximum) * 100}%` }} />
          <p className="text-xs text-text-muted">
            위 쇼츠 비율, 아래 방문율 · 영상 {area.videoCount}개
            {area.aiEstimatedPlaceCount > 0 && ` · AI가 지역을 추정한 장소 ${area.aiEstimatedPlaceCount}곳`}
          </p>
        </div>
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-bold text-text">
            이 지역의 할 일{todos !== null && ` ${todoEntries.length}건`}
          </h3>
          {todos === null && <p className="text-sm text-text-muted">할 일을 불러오는 중입니다.</p>}
          {todos !== null && todoEntries.length === 0 && (
            <p className="text-sm text-text-muted">이 지역에서 할 일이 없습니다.</p>
          )}
          <ul className="flex flex-col gap-2">
            {todoEntries.map(({ kind, item }) => (
              <li key={`${kind}-${item.placeKey}`} className="flex flex-col gap-1 rounded-notice border border-border px-4 py-3">
                <span className="text-xs text-text-muted">
                  {todoListLabelByKind[kind]} · 조회수 {formatCompactViewCount(item.viewCount)} · 영상 {item.videoCount}개
                </span>
                <span className="text-base font-bold text-text">{item.displayName}</span>
                <span className="text-sm text-text-muted">{item.why}</span>
              </li>
            ))}
          </ul>
        </section>
        {festivals !== null && festivals.isAvailable && festivals.festivals.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-text">주변 축제·행사 {festivals.festivals.length}건</h3>
            <ul className="flex flex-col gap-2">
              {festivals.festivals.map((festival) => (
                <FestivalCard key={`${festival.source}-${festival.id}`} festival={festival} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
