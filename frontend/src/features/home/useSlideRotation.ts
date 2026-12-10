"use client";

import { useEffect, useState } from "react";

// 사진이 바뀌는 간격 (밀리초)
const SLIDE_INTERVAL_MILLISECONDS = 7000;

/** 배경 슬라이드 순환: 자동 넘김(움직임 줄이기 설정이면 끔), 점을 누르면 그 장부터 다시 */
export function useSlideRotation(slideCount: number) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timerId = window.setTimeout(
      () => setActiveSlideIndex((index) => (index + 1) % slideCount),
      SLIDE_INTERVAL_MILLISECONDS,
    );
    return () => window.clearTimeout(timerId);
  }, [activeSlideIndex, slideCount]);

  return { activeSlideIndex, setActiveSlideIndex };
}
