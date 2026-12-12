"use client";

import { useMemo, useState } from "react";
import type { OperatorAreas, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { KeyNumberCard } from "@/design/components/KeyNumberCard";
import { Skeleton } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { AreaBubbleMap } from "./AreaBubbleMap";
import { AreaCategoryChips } from "./AreaCategoryChips";
import { AreaDetailPanel } from "./AreaDetailPanel";
import { AreaOverviewTable } from "./AreaOverviewTable";
import { AreaRankingChips } from "./AreaRankingChips";
import { AreaTodoDrawer } from "./AreaTodoDrawer";
import {
  collectCategoryNames,
  pickDefaultArea,
  toAreasSubtitle,
  toMapAreas,
  toNewlyAppearedRanking,
  toRisingRanking,
  type AreaTodoEntry,
} from "./areaDisplay";

interface AreasViewProps {
  areasResource: RemoteResource<OperatorAreas>;
  // 장소 상태·지역의 할 일을 찾는 데 씀 (아직 못 불러왔으면 null)
  todos: OperatorTodos | null;
  // 한눈에 보기에서 눌러 온 지역 (처음 고른 지역, 없으면 기본 지역)
  initialSelectedName: string | null;
  // 장소의 할 일을 처리한 뒤 할 일 다시 불러오기
  onTodosReloadRequested: () => void;
}

/** 지역 분석 화면: 집계 > 급상승·새로 등장 순위 > 분류 칩이 달린 원 지도 + 고른 지역 패널 > 전체 지역 표 */
export function AreasView({ areasResource, todos, initialSelectedName, onTodosReloadRequested }: AreasViewProps) {
  const { data, error, isFetching, reload } = areasResource;
  const [selectedName, setSelectedName] = useState<string | null>(initialSelectedName);
  const [selectedTodo, setSelectedTodo] = useState<AreaTodoEntry | null>(null);
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const mapAreas = useMemo(() => (data === null ? [] : toMapAreas(data.areas)), [data]);
  const categoryNames = useMemo(() => collectCategoryNames(mapAreas), [mapAreas]);
  const risingAreas = useMemo(() => toRisingRanking(mapAreas), [mapAreas]);
  const newlyAppearedAreas = useMemo(() => toNewlyAppearedRanking(mapAreas), [mapAreas]);
  const selectedArea =
    mapAreas.find((area) => area.name === selectedName) ?? pickDefaultArea(mapAreas);
  const shownSelectedName = selectedArea?.name ?? null;

  return (
    <>
      <OperatorPageHeader
        title="지역 분석"
        subtitle={data !== null && data.isAvailable ? toAreasSubtitle(data.risingMultiple) : undefined}
      />
      <div className="flex flex-col gap-6 px-4 pt-5.5 pb-14 sm:px-7">
        {data === null && error === null && (
          <div role="status" className="flex flex-col gap-4">
            <p className="text-base text-text">지역을 불러오는 중입니다.</p>
            <Skeleton className="h-96 w-full" />
          </div>
        )}
        {error !== null && (
          <ErrorState
            title={data === null ? "지역 분석을 불러오지 못했습니다" : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"}
            message={toDashboardErrorText(error)}
            retryLabel="다시 시도"
            onRetryRequested={reload}
          />
        )}
        {data !== null && !data.isAvailable && (
          <EmptyState title="지금은 지역 분석을 볼 수 없습니다" description="잠시 뒤에 다시 열어 주세요." />
        )}
        {data !== null && data.isAvailable && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <KeyNumberCard label="분석한 쇼츠" iconName="video" tone="teal" value={data.totalVideoCount} />
              <KeyNumberCard label="지도 표시 지역" iconName="mapPin" tone="accent" value={mapAreas.length} />
              <KeyNumberCard label="급상승 지역" iconName="trendingUp" tone="orange" value={mapAreas.filter((area) => area.isRising).length} />
              <KeyNumberCard label="AI 추정 장소" iconName="sparkles" isAiMark tone="purple" value={data.aiEstimatedPlaceCount} />
            </div>
            {data.pendingPlaceCount > 0 && (
              <InlineStatus tone="info" action={<Button variant="outline" size="small" onClick={reload}>다시 확인</Button>}>
                {data.pendingPlaceCount}곳은 지역을 확인하는 중입니다.
              </InlineStatus>
            )}
            {selectedArea === null ? (
              <EmptyState title="지도에 그릴 지역이 없습니다" description="최근 8주 안에 쇼츠가 나온 지역이 아직 없습니다." />
            ) : (
              <>
                <AreaRankingChips risingAreas={risingAreas} newlyAppearedAreas={newlyAppearedAreas} selectedName={shownSelectedName} onAreaSelected={setSelectedName} />
                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                  {/* 넓은 화면: 장소 목록이 길어도 지도가 머리 아래에 붙어 따라옴 */}
                  <div className={isFetching ? "flex min-w-0 flex-col gap-5 opacity-60 transition-opacity xl:sticky xl:top-22" : "flex min-w-0 flex-col gap-5 transition-opacity xl:sticky xl:top-22"}>
                    <div className="flex flex-col gap-3 rounded-notice border border-border bg-surface-muted p-4">
                      <AreaCategoryChips categoryNames={categoryNames} categoryName={categoryName} onCategorySelected={setCategoryName} />
                      <AreaBubbleMap areas={mapAreas} selectedName={shownSelectedName} categoryName={categoryName} onAreaSelected={setSelectedName} />
                      <p className="text-xs text-text-muted">원 크기 = 그 지역 쇼츠 수 · 진한 분홍 = 급상승 · 연한 분홍 = 늘어남 · 원을 누르면 오른쪽에 자세히</p>
                    </div>
                  </div>
                  <AreaDetailPanel area={selectedArea} categoryNames={categoryNames} categoryName={categoryName} onCategorySelected={setCategoryName} todos={todos} onTodoSelected={setSelectedTodo} />
                </div>
                <AreaOverviewTable areas={mapAreas} outsideAreas={data.outsideAreas} selectedName={shownSelectedName} onAreaSelected={setSelectedName} />
              </>
            )}
          </>
        )}
      </div>
      <AreaTodoDrawer
        entry={selectedTodo}
        onResolved={() => {
          setSelectedTodo(null);
          onTodosReloadRequested();
        }}
        onCloseRequested={() => setSelectedTodo(null)}
      />
    </>
  );
}
