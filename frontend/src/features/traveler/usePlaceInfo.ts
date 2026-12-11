"use client";

import { useEffect, useState } from "react";
import { fetchCityNow, fetchNearbyInfo, fetchTransit } from "@/api/seoulitApiClient";
import type { NearbyInfo, UiLanguage } from "@/api/seoulitApiTypes";
import type { CityNow, Transit } from "@/api/seoulitLiveInfoApiTypes";

// 실시간 값이라 이 시간이 지나면 다시 조회
const CACHE_MILLISECONDS = 300_000;
const requestByKey = new Map<string, { startedAt: number; request: Promise<unknown> }>();

/** 키가 같으면 잠시 재사용하는 조회 (키가 null 이면 조회 안 함, 실패는 null) */
export function useCachedRequest<Result>(requestKey: string | null, request: () => Promise<Result>) {
  const [loaded, setLoaded] = useState<{ requestKey: string; result: Result | null } | null>(null);

  useEffect(() => {
    if (requestKey === null) {
      return;
    }
    let isCancelled = false;
    const cached = requestByKey.get(requestKey);
    const pending =
      cached && Date.now() - cached.startedAt < CACHE_MILLISECONDS
        ? (cached.request as Promise<Result>)
        : request();
    if (pending !== cached?.request) {
      requestByKey.set(requestKey, { startedAt: Date.now(), request: pending });
    }
    pending
      .then((result) => {
        if (!isCancelled) setLoaded({ requestKey, result });
      })
      .catch(() => {
        requestByKey.delete(requestKey);
        if (!isCancelled) setLoaded({ requestKey, result: null });
      });
    return () => {
      isCancelled = true;
    };
    // 요청 함수는 키로 결정됨
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const isSettled = loaded !== null && loaded.requestKey === requestKey;
  return {
    result: isSettled ? loaded.result : null,
    isLoading: requestKey !== null && !isSettled,
    hasFailed: isSettled && loaded.result === null,
  };
}

export interface PlaceInfo {
  nearbyInfo: NearbyInfo | null;
  cityNow: CityNow | null;
  transit: Transit | null;
  // 조회할 좌표가 있는지
  hasPoint: boolean;
  // 교통을 실제로 받아 온 시각 (제목의 "기준" 표시)
  transitFetchedAt: string | null;
  // false: 장소를 아직 고르지 않아 교통을 조회하지 않음
  isTransitRequested: boolean;
  isLoading: boolean;
  hasFailed: boolean;
}

/** 선택한 장소의 주변·실시간 정보 조회 (좌표가 없으면 모두 null, 교통은 사용자가 고른 장소만: 외부 하루 한도) */
export function usePlaceInfo(
  latitude: number | null,
  longitude: number | null,
  uiLanguage: UiLanguage,
  isChosenByUser: boolean,
): PlaceInfo {
  const pointKey = latitude === null || longitude === null ? null : `${latitude},${longitude}`;
  const nearby = useCachedRequest(pointKey && `nearby:${pointKey}:${uiLanguage}`, () =>
    fetchNearbyInfo(latitude as number, longitude as number, uiLanguage),
  );
  const city = useCachedRequest(pointKey && `city:${pointKey}`, () =>
    fetchCityNow(latitude as number, longitude as number),
  );
  const transitKey = pointKey !== null && isChosenByUser ? `transit:${pointKey}` : null;
  const transit = useCachedRequest(transitKey, () =>
    fetchTransit(latitude as number, longitude as number).then((result) => ({ result, fetchedAt: new Date().toISOString() })),
  );
  return {
    nearbyInfo: nearby.result,
    // 실패한 조회는 null (해당 칸 숨김)
    cityNow: city.result,
    transit: transit.result?.result ?? null,
    transitFetchedAt: transit.result?.fetchedAt ?? null,
    hasPoint: pointKey !== null,
    isTransitRequested: transitKey !== null,
    isLoading: nearby.isLoading || city.isLoading,
    hasFailed: nearby.hasFailed,
  };
}
