"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { UI_LANGUAGE_STORAGE_KEY } from "./storageKeys";
import { DEFAULT_UI_LANGUAGE, resolveUiLanguage } from "./uiLanguages";

const languageChangeListeners = new Set<() => void>();

function subscribeToLanguageChange(onLanguageChanged: () => void) {
  languageChangeListeners.add(onLanguageChanged);
  return () => {
    languageChangeListeners.delete(onLanguageChanged);
  };
}

// 저장된 언어 (없음·모르는 값이면 브라우저 언어, 저장소 접근 불가면 기본 en)
function readStoredUiLanguage(): UiLanguage {
  const browserTags = window.navigator.languages ?? [window.navigator.language];
  try {
    return resolveUiLanguage(window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY), browserTags);
  } catch {
    return resolveUiLanguage(null, browserTags);
  }
}

/** 화면 언어: localStorage 에 보관(첫 방문은 브라우저 언어), 서버·첫 수화에서는 기본 en (브라우저에서 바로 저장값으로 다시 그림) */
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
