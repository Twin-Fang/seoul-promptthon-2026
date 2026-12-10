"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 화면에 보이는 동안만 늘어나는 틱 번호 (반복 애니메이션용)
 * 움직임 줄이기 설정이면 isStill = true, 틱은 멈춤
 */
export function useTicker<ElementType extends HTMLElement>(intervalMilliseconds: number) {
  const elementRef = useRef<ElementType>(null);
  const [tickIndex, setTickIndex] = useState(0);
  const [isStill, setIsStill] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (element === null) {
      return;
    }
    let timerId: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timerId);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setIsStill(true);
        return;
      }
      if (entry.isIntersecting) {
        timerId = window.setInterval(
          () => setTickIndex((previousTick) => previousTick + 1),
          intervalMilliseconds,
        );
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearInterval(timerId);
    };
  }, [intervalMilliseconds]);

  return { elementRef, tickIndex, isStill };
}
