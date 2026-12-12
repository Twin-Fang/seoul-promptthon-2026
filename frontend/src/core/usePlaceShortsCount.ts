"use client";

import { useEffect, useState } from "react";
import { fetchPlaceShortCounts } from "@/api/seoulitApiClient";
import { createBatchedLookup } from "./batchedLookup";

// 카드마다 따로 묻지 않고 100ms 안에 모인 키를 한 번에 묻기 (서버 1회 최대 50개, 속도 제한 보호)
const BATCH_WAIT_MILLISECONDS = 100;
const BATCH_MAXIMUM_KEY_COUNT = 50;
const lookupPlaceShortCount = createBatchedLookup(fetchPlaceShortCounts, BATCH_WAIT_MILLISECONDS, BATCH_MAXIMUM_KEY_COUNT);

/** 장소 키 > 관련 쇼츠 수 (키가 없거나 조회 전·실패는 null, 호출하는 쪽은 1 이상일 때만 표시) */
export function usePlaceShortsCount(placeKey: string | null): number | null {
  const [result, setResult] = useState<{ placeKey: string; shortCount: number | null } | null>(null);
  useEffect(() => {
    if (placeKey === null) {
      return;
    }
    let isCancelled = false;
    void lookupPlaceShortCount(placeKey).then((shortCount) => {
      if (!isCancelled) {
        setResult({ placeKey, shortCount });
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [placeKey]);
  return result?.placeKey === placeKey ? result.shortCount : null;
}
