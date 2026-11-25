"use client";

import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/** 브라우저에서 그려진 뒤인지 (서버·첫 수화에서는 false: 브라우저 저장소 읽기 전 확인용) */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
