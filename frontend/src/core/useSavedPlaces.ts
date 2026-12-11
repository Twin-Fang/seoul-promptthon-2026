"use client";

import { useCallback } from "react";
import { mergeSavedPlaceDetail, parseSavedPlaceDetails, type SavedPlaceDetail } from "./savedPlaceDetails";
import { SAVED_PLACE_DETAILS_STORAGE_KEY, SAVED_PLACES_STORAGE_KEY } from "./storageKeys";
import { readStoredNameList, readStoredText, useStoredNameList, writeStoredNameList, writeStoredText } from "./storedNameList";

// 카드 표시 값 보관 (바뀐 때만 씀, 해제해도 남겨 서버 해제 전송에 분류 사용)
export function rememberSavedPlaceDetail(placeName: string, detail: SavedPlaceDetail) {
  const details = parseSavedPlaceDetails(readStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY));
  const merged = mergeSavedPlaceDetail(details[placeName], detail);
  if (JSON.stringify(details[placeName]) !== JSON.stringify(merged)) {
    writeStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY, JSON.stringify({ ...details, [placeName]: merged }));
  }
}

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

  return { savedNames, isSavedPlace: (placeName: string) => savedNames.includes(placeName), toggleSavedPlace };
}
