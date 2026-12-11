"use client";

import { useCallback, useSyncExternalStore } from "react";

// 맨 위에서 이만큼(px)만 내려가도 스크롤됨으로 본다 (떨림 방지)
const DEFAULT_SCROLL_THRESHOLD_PIXELS = 8;

/** 세로 스크롤 위치가 기준을 넘었는지 */
export function hasScrolledPastThreshold(scrollOffsetPixels: number, thresholdPixels: number): boolean {
  return scrollOffsetPixels > thresholdPixels;
}

/** 창이 기준 이상 내려갔는지 (머리줄 알약 전환용, 기준은 숫자 또는 호출 시점에 계산하는 함수) */
export function useHasScrolledPastTop(
  scrollThreshold: number | (() => number) = DEFAULT_SCROLL_THRESHOLD_PIXELS,
): boolean {
  const subscribeToScroll = useCallback((onScrollChanged: () => void) => {
    window.addEventListener("scroll", onScrollChanged, { passive: true });
    window.addEventListener("resize", onScrollChanged);
    return () => {
      window.removeEventListener("scroll", onScrollChanged);
      window.removeEventListener("resize", onScrollChanged);
    };
  }, []);

  const readHasScrolled = useCallback(() => {
    const thresholdPixels = typeof scrollThreshold === "function" ? scrollThreshold() : scrollThreshold;
    return hasScrolledPastThreshold(window.scrollY, thresholdPixels);
  }, [scrollThreshold]);

  // 서버·첫 수화에서는 맨 위로 간주
  return useSyncExternalStore(subscribeToScroll, readHasScrolled, () => false);
}
