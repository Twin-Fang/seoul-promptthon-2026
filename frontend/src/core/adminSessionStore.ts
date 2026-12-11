"use client";

import { useSyncExternalStore } from "react";

// sessionStorage: 관리자 세션 토큰 (탭을 닫으면 사라짐)
const ADMIN_TOKEN_STORAGE_KEY = "seoulit.admin.sessionToken";

const listeners = new Set<() => void>();

export function readAdminToken(): string | null {
  return typeof window === "undefined"
    ? null
    : window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
}

/** 토큰 저장, null 이면 삭제 (로그아웃·만료) > 구독 화면 갱신 */
export function saveAdminToken(token: string | null): void {
  if (token === null) {
    window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } else {
    window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 로그인 상태 (서버·첫 수화에서는 false) */
export function useIsAdminSignedIn(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => readAdminToken() !== null,
    () => false,
  );
}
