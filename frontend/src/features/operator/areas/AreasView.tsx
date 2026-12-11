"use client";

import { useMemo, useState } from "react";
import type { OperatorAreas, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import type { RemoteResource } from "@/core/useRemoteResource";
import { formatCount } from "@/core/seoulitFormatters";
import { Icon } from "@/design/components/Icon";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Skeleton } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { AreaBubbleMap } from "./AreaBubbleMap";
import { AreaCategoryChips } from "./AreaCategoryChips";
import { AreaDetailPanel } from "./AreaDetailPanel";
import { AreaOverviewTable } from "./AreaOverviewTable";
import { AreaRankingChips } from "./AreaRankingChips";
import {
  collectCategoryNames,
  pickDefaultArea,
  toAreasSubtitle,
  toMapAreas,
  toNewlyAppearedRanking,
  toRisingRanking,
} from "./areaDisplay";

interface AreasViewProps {
  areasResource: RemoteResource<OperatorAreas>;
  // 장소 상태·지역의 할 일을 찾는 데 씀 (아직 못 불러왔으면 null)
  todos: OperatorTodos | null;
}

/** 뜨는 지역 화면: 집계 > 급상승·새로 등장 순위 > 분류 칩이 달린 원 지도 + 고른 지역 패널 > 전체 지역 표 */
export function AreasView({ areasResource, todos }: AreasViewProps) {
  const { data, error, isFetching, reload } = areasResource;
  const [selectedName, setSelectedName] = useState<string | null>(null);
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
        title="뜨는 지역"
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
            title={data === null ? "뜨는 지역을 불러오지 못했습니다" : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"}
            message={toDashboardErrorText(error)}
            retryLabel="다시 시도"
            onRetryRequested={reload}
          />
        )}
        {data !== null && !data.isAvailable && (
          <EmptyState title="지금은 뜨는 지역을 볼 수 없습니다" description="잠시 뒤에 다시 열어 주세요." />
        )}
        {data !== null && data.isAvailable && (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([
                ["video", "분석된 쇼츠", data.totalVideoCount],
                ["mapPin", "지도 표시 지역", mapAreas.length],
                ["trendingUp", "급상승 지역", mapAreas.filter((area) => area.isRising).length],
                ["sparkles", "AI 추정 장소", data.aiEstimatedPlaceCount],
              ] as const).map(([icon, label, count]) => (
                <div key={label} className="rounded-notice border border-border bg-surface p-4">
                  <dt className="flex items-center gap-2 text-sm text-text-muted"><Icon name={icon} className="size-4 shrink-0 text-accent-text" />{label}</dt>
                  <dd className="mt-2 text-title font-extrabold text-text tabular-nums">{formatCount(count)}</dd>
                </div>
              ))}
            </dl>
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
                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
                  <div className={isFetching ? "flex min-w-0 flex-col gap-5 opacity-60 transition-opacity" : "flex min-w-0 flex-col gap-5 transition-opacity"}>
                    <div className="flex flex-col gap-3 rounded-notice border border-border bg-surface-muted p-4">
                      <AreaCategoryChips categoryNames={categoryNames} categoryName={categoryName} onCategorySelected={setCategoryName} />
                      <AreaBubbleMap areas={mapAreas} selectedName={shownSelectedName} categoryName={categoryName} onAreaSelected={setSelectedName} />
                      <p className="text-xs text-text-muted">원 크기 = 그 지역 쇼츠 수 · 강조색 = 급상승 · 원을 누르면 오른쪽에 자세히</p>
                    </div>
                    <AreaOverviewTable areas={mapAreas} outsideAreas={data.outsideAreas} selectedName={shownSelectedName} onAreaSelected={setSelectedName} />
                  </div>
                  <AreaDetailPanel area={selectedArea} categoryNames={categoryNames} categoryName={categoryName} onCategorySelected={setCategoryName} todos={todos} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
