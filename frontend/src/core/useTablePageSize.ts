"use client";

import { useCallback, useSyncExternalStore } from "react";
import { TABLE_PAGE_SIZE_STORAGE_KEY_PREFIX } from "./storageKeys";
import { DEFAULT_TABLE_PAGE_SIZE, parseTablePageSize } from "./tablePageSize";

// 같은 화면의 다른 훅에 바뀜을 알리는 목록
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

/** 표별 한 쪽 건수: [건수, 바꾸기] (서버·첫 그리기는 기본값, 저장소를 못 읽으면 기본값) */
export function useTablePageSize(tableName: string): [number, (pageSize: number) => void] {
  const storageKey = `${TABLE_PAGE_SIZE_STORAGE_KEY_PREFIX}${tableName}`;
  const pageSize = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return parseTablePageSize(window.localStorage.getItem(storageKey));
      } catch {
        return DEFAULT_TABLE_PAGE_SIZE;
      }
    },
    () => DEFAULT_TABLE_PAGE_SIZE,
  );
  const changePageSize = useCallback(
    (changedPageSize: number) => {
      try {
        window.localStorage.setItem(storageKey, String(changedPageSize));
      } catch {
        // 저장소를 못 써도 이번 화면에서는 바뀐 값 유지 못 함 (기본값 표시)
      }
      listeners.forEach((listener) => listener());
    },
    [storageKey],
  );
  return [pageSize, changePageSize];
}
