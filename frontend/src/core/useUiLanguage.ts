"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { UI_LANGUAGE_STORAGE_KEY } from "./storageKeys";

const DEFAULT_UI_LANGUAGE: UiLanguage = "en";
const languageChangeListeners = new Set<() => void>();

function subscribeToLanguageChange(onLanguageChanged: () => void) {
  languageChangeListeners.add(onLanguageChanged);
  return () => {
    languageChangeListeners.delete(onLanguageChanged);
  };
}

// 저장된 언어 (없음·모르는 값·저장소 접근 불가면 기본 en)
function readStoredUiLanguage(): UiLanguage {
  try {
    return window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) === "ko"
      ? "ko"
      : DEFAULT_UI_LANGUAGE;
  } catch {
    return DEFAULT_UI_LANGUAGE;
  }
}

/** 화면 언어: localStorage 에 보관, 서버·첫 수화에서는 기본 en (브라우저에서 바로 저장값으로 다시 그림) */
export function useUiLanguage(): [UiLanguage, (uiLanguage: UiLanguage) => void] {
  const uiLanguage = useSyncExternalStore(
    subscribeToLanguageChange,
    readStoredUiLanguage,
    () => DEFAULT_UI_LANGUAGE,
  );
  const changeUiLanguage = useCallback((nextUiLanguage: UiLanguage) => {
    try {
      window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, nextUiLanguage);
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 유지되지 않음 (조용히 넘어감)
    }
    languageChangeListeners.forEach((onLanguageChanged) => onLanguageChanged());
  }, []);
  return [uiLanguage, changeUiLanguage];
}
