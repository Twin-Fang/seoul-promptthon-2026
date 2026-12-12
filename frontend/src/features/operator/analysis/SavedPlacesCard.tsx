"use client";

import { fetchSavedPlaceStatistics } from "@/api/seoulitSavedPlaceApiClient";
import { useRemoteResource } from "@/core/useRemoteResource";
import { formatCount } from "@/core/seoulitFormatters";
import { BarList } from "@/design/components/BarList";
import { Skeleton } from "@/design/components/Skeleton";
import { ChartPanel } from "../ChartPanel";

const TOP_SAVED_PLACE_COUNT = 5;
// 저장 통계 기간: 전체 기간, 분류 전체
const ALL_SAVED_PLACE_FILTER = { days: null, category: null } as const;

const fetchAllSavedPlaceStatistics = () => fetchSavedPlaceStatistics(ALL_SAVED_PLACE_FILTER);

/** 여행자가 저장한 장소 상위 5곳 (주와 무관한 전체 기간, 불러오지 못하면 카드를 그리지 않음) */
export function SavedPlacesCard() {
  const { data: statistics, error } = useRemoteResource(fetchAllSavedPlaceStatistics);
  if (error !== null) {
    return null;
  }
  const topPlaces = statistics?.topPlaces.slice(0, TOP_SAVED_PLACE_COUNT) ?? [];
  return (
    <ChartPanel title="여행자가 저장한 장소" iconName="heart" periodLabel="전체 기간" description="하트를 눌러 저장한 사람이 많은 장소 (저장 수)">
      {statistics === null ? (
        <Skeleton className="h-32 w-full" />
      ) : topPlaces.length === 0 ? (
        <p className="text-sm text-text-muted">아직 저장한 장소가 없습니다</p>
      ) : (
        <BarList
          chartLabel="장소별 저장 수"
          items={topPlaces.map((place) => ({
            itemKey: place.placeName,
            label: place.placeName,
            value: place.count,
            valueText: `${formatCount(place.count)}건`,
          }))}
        />
      )}
    </ChartPanel>
  );
}
