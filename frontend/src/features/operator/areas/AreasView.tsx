"use client";

import { useState } from "react";
import type { OperatorAreas, OperatorTodos } from "@/api/seoulitOperatorApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import type { RemoteResource } from "@/core/useRemoteResource";
import { Button } from "@/design/components/Button";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { ExternalLink } from "@/design/components/ExternalLink";
import { InlineStatus } from "@/design/components/InlineStatus";
import { Skeleton } from "@/design/components/Skeleton";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { AreaBubbleMap } from "./AreaBubbleMap";
import { AreaDetailPanel } from "./AreaDetailPanel";
import { toMapAreas, toRisingCriterionSentence } from "./areaDisplay";

interface AreasViewProps {
  areasResource: RemoteResource<OperatorAreas>;
  // 지역의 할 일을 찾는 데 씀 (아직 못 불러왔으면 null)
  todos: OperatorTodos | null;
}

/** 뜨는 지역 화면: 기준 문장·출처 > 지도 + 고른 지역 상세 > 실태조사에 없는 지역 */
export function AreasView({ areasResource, todos }: AreasViewProps) {
  const { data, error, isFetching, reload } = areasResource;
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const selectedArea = data?.areas.find((area) => area.name === selectedName) ?? null;
  const mapAreas = data === null ? [] : toMapAreas(data.areas);

  return (
    <>
      <OperatorPageHeader
        title="뜨는 지역"
        subtitle={data !== null && data.isAvailable ? `분석한 쇼츠 ${formatCount(data.totalVideoCount)}개` : undefined}
      />
      <div className="flex flex-col gap-6 px-4 pt-5.5 pb-14 sm:px-7">
        {data === null && error === null && (
          <div role="status" className="flex flex-col gap-4">
            <p className="text-base text-text">지역을 불러오는 중입니다. 장소마다 지역을 확인하느라 시간이 걸릴 수 있습니다.</p>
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
            <div className="flex flex-col gap-1">
              <h2 className="text-lead font-extrabold text-text">
                {toRisingCriterionSentence(data.minimumVideoCount, data.risingMultiple)}
              </h2>
              <p className="text-xs text-text-muted">
                방문율 출처: <ExternalLink externalUrl={data.sourceUrl}>{data.source}</ExternalLink>
                {` (표본 ${formatCount(data.sampleSize)}명) · 쇼츠 비율은 전체 영상 ${formatCount(data.totalVideoCount)}개 중 해당 지역 영상의 비율`}
              </p>
            </div>
            {data.pendingPlaceCount > 0 && (
              <InlineStatus
                tone="info"
                action={<Button variant="outline" size="small" onClick={reload}>다시 확인</Button>}
              >
                {data.pendingPlaceCount}곳은 지역을 확인하는 중입니다.
              </InlineStatus>
            )}
            <div className={selectedArea === null ? "" : "grid gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]"}>
              <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
                {mapAreas.length === 0 ? (
                  <EmptyState title="지도에 그릴 지역이 없습니다" description="영상이 1개 이상인 조사 지역이 아직 없습니다." />
                ) : (
                  <AreaBubbleMap areas={mapAreas} selectedName={selectedName} onAreaSelected={setSelectedName} size="large" />
                )}
              </div>
              {selectedArea !== null && (
                <AreaDetailPanel area={selectedArea} todos={todos} onCloseRequested={() => setSelectedName(null)} />
              )}
            </div>
            {data.outsideAreas.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-text">실태조사에 없는 지역</h2>
                  <p className="text-xs text-text-muted">방문율이 없어 배수를 계산하지 않고, 지도에도 표시하지 않습니다</p>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {data.outsideAreas.map((outsideArea) => (
                    <li key={outsideArea.name} className="rounded-notice border border-dashed border-border-strong px-4 py-2 text-sm text-text">
                      <span className="font-bold">{outsideArea.name}</span>
                      <span className="ml-2 text-text-muted">영상 {outsideArea.videoCount}개</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
