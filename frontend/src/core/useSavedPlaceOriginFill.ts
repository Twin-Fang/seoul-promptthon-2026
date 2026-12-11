"use client";

import { useEffect } from "react";
import { fetchSavedPlaceOrigins } from "@/api/seoulitSavedPlaceApiClient";
import { applySavedPlaceOrigins, hasSavedPlaceWithoutShareId } from "./applySavedPlaceOrigins";
import { parseSavedPlaceDetails, type SavedPlaceDetails } from "./savedPlaceDetails";
import { readExistingClientToken } from "./savedPlaceClientToken";
import { SAVED_PLACE_DETAILS_STORAGE_KEY } from "./storageKeys";
import { readStoredText, writeStoredText } from "./storedNameList";

// 이 화면이 열려 있는 동안 1번만 조회 (실패해도 다시 부르지 않음)
let hasRequestedOrigins = false;

/**
 * 예전 항목 채우기: shareId 없는 항목이 있을 때만 서버 출처를 1번 조회 > 저장 값에 채움
 * 실패해도 화면은 저장된 값 그대로 동작
 */
export function useSavedPlaceOriginFill(savedKeys: string[], details: SavedPlaceDetails, isReady: boolean) {
  const hasUnfilledPlace = hasSavedPlaceWithoutShareId(savedKeys, details);
  useEffect(() => {
    const clientToken = readExistingClientToken();
    if (!isReady || !hasUnfilledPlace || hasRequestedOrigins || clientToken === null) {
      return;
    }
    hasRequestedOrigins = true;
    fetchSavedPlaceOrigins(clientToken)
      .then((origins) => {
        // 응답 사이에 바뀐 값은 읽어 온 최신 값에 채움
        const currentDetails = parseSavedPlaceDetails(readStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY));
        const filledDetails = applySavedPlaceOrigins(savedKeys, currentDetails, origins);
        if (filledDetails !== null) {
          writeStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY, JSON.stringify(filledDetails));
        }
      })
      .catch(() => {});
  }, [isReady, hasUnfilledPlace, savedKeys]);
}
