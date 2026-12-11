"use client";

import { useCallback } from "react";
import { mergeSavedPlaceDetail, parseSavedPlaceDetails, type SavedPlaceDetail } from "./savedPlaceDetails";
import { migrateLegacySavedPlace } from "./savedPlaceKeys";
import { SAVED_PLACE_DETAILS_STORAGE_KEY, SAVED_PLACES_STORAGE_KEY } from "./storageKeys";
import { readStoredNameList, readStoredText, useStoredNameList, writeStoredNameList, writeStoredText } from "./storedNameList";

// 카드 표시 값 보관 (바뀐 때만 씀, 해제해도 남겨 서버 해제 전송에 분류 사용)
export function rememberSavedPlaceDetail(savedKey: string, detail: SavedPlaceDetail) {
  const details = parseSavedPlaceDetails(readStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY));
  const merged = mergeSavedPlaceDetail(details[savedKey], detail);
  if (JSON.stringify(details[savedKey]) !== JSON.stringify(merged)) {
    writeStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY, JSON.stringify({ ...details, [savedKey]: merged }));
  }
}

// 예전 이름 키 저장분을 식별자 키로 이전 (목록·표시 값 함께, 옮길 것이 없으면 아무것도 안 씀)
export function migrateLegacySavedPlaceStorage(legacyName: string, savedKey: string) {
  const migrated = migrateLegacySavedPlace(
    {
      savedKeys: readStoredNameList(SAVED_PLACES_STORAGE_KEY),
      details: parseSavedPlaceDetails(readStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY)),
    },
    legacyName,
    savedKey,
  );
  if (migrated) {
    writeStoredText(SAVED_PLACE_DETAILS_STORAGE_KEY, JSON.stringify(migrated.details));
    writeStoredNameList(SAVED_PLACES_STORAGE_KEY, migrated.savedKeys);
  }
}

/** 저장한 장소: 화면 상태는 이 브라우저에 보관 (서버 전송은 useSavedPlaceSync) */
export function useSavedPlaces() {
  const savedKeys = useStoredNameList(SAVED_PLACES_STORAGE_KEY);

  const toggleSavedPlace = useCallback((savedKey: string) => {
    const keys = readStoredNameList(SAVED_PLACES_STORAGE_KEY);
    const nextKeys = keys.includes(savedKey)
      ? keys.filter((key) => key !== savedKey)
      : [...keys, savedKey];
    writeStoredNameList(SAVED_PLACES_STORAGE_KEY, nextKeys);
  }, []);

  return { savedKeys, isSavedPlace: (savedKey: string) => savedKeys.includes(savedKey), toggleSavedPlace };
}
