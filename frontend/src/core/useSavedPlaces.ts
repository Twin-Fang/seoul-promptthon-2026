"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SAVED_PLACES_STORAGE_KEY } from "./storageKeys";

// 같은 화면의 하트끼리 바로 맞추기 위한 구독 목록
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const readRawValue = () => {
  try {
    return window.localStorage.getItem(SAVED_PLACES_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};

function parseNames(rawValue: string): string[] {
  try {
    const parsed: unknown = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** 저장한 장소: 이 브라우저에만 보관 (서버로 보내지 않음) */
export function useSavedPlaces() {
  const savedNames = parseNames(useSyncExternalStore(subscribe, readRawValue, () => "[]"));

  const toggleSavedPlace = useCallback((placeName: string) => {
    const names = parseNames(readRawValue());
    const nextNames = names.includes(placeName)
      ? names.filter((name) => name !== placeName)
      : [...names, placeName];
    try {
      window.localStorage.setItem(SAVED_PLACES_STORAGE_KEY, JSON.stringify(nextNames));
    } catch {
      // 저장소를 못 쓰는 브라우저: 하트만 바뀌지 않음
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { isSavedPlace: (placeName: string) => savedNames.includes(placeName), toggleSavedPlace };
}
