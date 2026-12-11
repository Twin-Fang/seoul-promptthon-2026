"use client";

import { useMemo, useState } from "react";
import { fetchOperatorFestivals } from "@/api/seoulitOperatorApiClient";
import type { FestivalSource } from "@/api/seoulitOperatorApiTypes";
import { formatCount } from "@/core/seoulitFormatters";
import { useRemoteResource } from "@/core/useRemoteResource";
import { EmptyState } from "@/design/components/EmptyState";
import { ErrorState } from "@/design/components/ErrorState";
import { Skeleton } from "@/design/components/Skeleton";
import { joinClassNames } from "@/design/joinClassNames";
import { toDashboardErrorText } from "@/features/dashboard/dashboardLabels";
import { OperatorPageHeader } from "../OperatorPageHeader";
import { FilterSelect } from "../todo/TodoFilterControls";
import { TodoPagination } from "../todo/TodoPagination";
import { FestivalCard } from "./FestivalCard";
import { festivalSources, toFestivalSourceLabel } from "./festivalLabels";

const sourceOptions = festivalSources.map((source) => ({
  value: source,
  text: toFestivalSourceLabel(source),
}));

/** 축제·행사 화면: 지역·출처로 골라 보는 목록, 이전·다음 쪽 (보기만) */
export function FestivalsView() {
  const [areaName, setAreaName] = useState<string | null>(null);
  const [source, setSource] = useState<FestivalSource | null>(null);
  const [page, setPage] = useState(1);
  const fetchFestivals = useMemo(
    () => () => fetchOperatorFestivals({ areaName, source, page }),
    [areaName, source, page],
  );
  const { data, error, isFetching, reload } = useRemoteResource(fetchFestivals);
  const areaOptions = (data?.areaNames ?? []).map((name) => ({ value: name, text: name }));

  // 거르는 값이 바뀌면 첫 쪽부터
  const changeArea = (nextAreaName: string | null) => {
    setAreaName(nextAreaName);
    setPage(1);
  };
  const changeSource = (nextSource: string | null) => {
    setSource(nextSource as FestivalSource | null);
    setPage(1);
  };
  const changePage = (nextPage: number) => {
    window.scrollTo({ top: 0 });
    setPage(nextPage);
  };

  // 건수를 모르면(null) 다음 쪽이 있다는 값으로 쪽 수를 어림
  const pageCount =
    data === null
      ? 1
      : data.hasNext
        ? data.page + 1
        : data.page;

  return (
    <>
      <OperatorPageHeader
        title="축제·행사"
        subtitle={data?.totalCount != null ? `전체 ${formatCount(data.totalCount)}건` : undefined}
      />
      <div className="flex flex-col gap-5 px-4 pt-5.5 pb-14 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect label="지역" value={areaName} options={areaOptions} onValueChanged={changeArea} />
          <FilterSelect label="출처" value={source} options={sourceOptions} onValueChanged={changeSource} />
        </div>
        {data === null && error === null && (
          <div role="status" aria-label="축제·행사를 불러오는 중" className="flex flex-col gap-3">
            {Array.from({ length: 5 }, (_, rowIndex) => (
              <Skeleton key={rowIndex} className="h-20 w-full" />
            ))}
          </div>
        )}
        {error !== null && (
          <ErrorState
            title={data === null ? "축제·행사를 불러오지 못했습니다" : "최신 값을 불러오지 못해 이전 값을 보여 줍니다"}
            message={toDashboardErrorText(error)}
            retryLabel="다시 시도"
            onRetryRequested={reload}
          />
        )}
        {data !== null && !data.isAvailable && (
          <EmptyState title="지금은 축제·행사를 볼 수 없습니다" description="잠시 뒤에 다시 열어 주세요." />
        )}
        {data !== null && data.isAvailable && data.requiresArea && (
          <EmptyState title="지역을 골라 주세요" description="지역을 고르면 그 주변의 축제·행사가 보입니다." />
        )}
        {data !== null && data.isAvailable && !data.requiresArea && data.festivals.length === 0 && (
          <EmptyState title="축제·행사가 없습니다" description="고른 조건에 맞는 축제·행사가 없습니다." />
        )}
        {data !== null && data.festivals.length > 0 && (
          <div className={joinClassNames("transition-opacity duration-(--seoulit-duration-base)", isFetching && "opacity-60")}>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.festivals.map((festival) => (
                <FestivalCard key={`${festival.source}-${festival.id}`} festival={festival} />
              ))}
            </ul>
            <TodoPagination page={data.page} pageCount={pageCount} onPageChanged={changePage} />
          </div>
        )}
      </div>
    </>
  );
}
