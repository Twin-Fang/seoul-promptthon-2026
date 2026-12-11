"use client";

import { useCallback } from "react";
import { SAVED_PLACES_STORAGE_KEY } from "./storageKeys";
import { readStoredNameList, useStoredNameList, writeStoredNameList } from "./storedNameList";

/** 저장한 장소: 화면 상태는 이 브라우저에 보관 (서버 전송은 useSavedPlaceSync) */
export function useSavedPlaces() {
  const savedNames = useStoredNameList(SAVED_PLACES_STORAGE_KEY);

  const toggleSavedPlace = useCallback((placeName: string) => {
    const names = readStoredNameList(SAVED_PLACES_STORAGE_KEY);
    const nextNames = names.includes(placeName)
      ? names.filter((name) => name !== placeName)
      : [...names, placeName];
    writeStoredNameList(SAVED_PLACES_STORAGE_KEY, nextNames);
  }, []);

  return { isSavedPlace: (placeName: string) => savedNames.includes(placeName), toggleSavedPlace };
}
