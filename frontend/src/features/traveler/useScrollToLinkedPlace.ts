"use client";

import { useEffect, type RefObject } from "react";

// 위쪽(영상, 타임라인) 높이가 바뀔 수 있는 시간: 이 동안만 위치를 다시 맞춤
const ALIGN_WATCH_MILLISECONDS = 4000;
// 사용자가 직접 움직였다고 보는 입력 (프로그램 스크롤은 포함되지 않음)
const USER_SCROLL_EVENT_NAMES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * 링크로 열린 장소의 상세 구역을 화면 위쪽에 맞춤: 처음 > 위쪽 높이가 바뀔 때마다 (4초 동안)
 * 사용자가 스크롤·터치·키 입력을 했으면 그 뒤로는 옮기지 않음 (머리줄 가림은 대상의 scroll-margin 이 처리)
 */
export function useScrollToLinkedPlace(targetRef: RefObject<HTMLElement | null>, isEnabled: boolean): void {
  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    let hasUserScrolled = false;
    const alignTarget = () => {
      if (!hasUserScrolled) {
        targetRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
      }
    };
    const markUserScrolled = () => {
      hasUserScrolled = true;
    };
    USER_SCROLL_EVENT_NAMES.forEach((eventName) => window.addEventListener(eventName, markUserScrolled, { passive: true }));
    alignTarget();
    // 문서 높이가 바뀔 때(사진·영상 줄이 자리를 잡을 때)마다 다시 맞춤
    const resizeObserver = new ResizeObserver(alignTarget);
    resizeObserver.observe(document.body);
    const stopTimerId = window.setTimeout(() => resizeObserver.disconnect(), ALIGN_WATCH_MILLISECONDS);
    return () => {
      window.clearTimeout(stopTimerId);
      resizeObserver.disconnect();
      USER_SCROLL_EVENT_NAMES.forEach((eventName) => window.removeEventListener(eventName, markUserScrolled));
    };
  }, [targetRef, isEnabled]);
}
