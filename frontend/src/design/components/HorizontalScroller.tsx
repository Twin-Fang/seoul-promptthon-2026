"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";
import { Icon } from "./Icon";

// 끝으로 보는 여유 (줄 밖으로 살짝 나가는 장식선 무시)
const SCROLL_EDGE_TOLERANCE_PIXELS = 12;
// 화살표 1번에 넘기는 폭 (보이는 폭 대비)
const SCROLL_PAGE_RATIO = 0.8;

interface HorizontalScrollerProps {
  children: ReactNode;
  previousLabel: string;
  nextLabel: string;
  // 바뀌면 해당 순서의 항목이 보이도록 이동
  focusedIndex?: number;
  // 항목 간격
  gapClassName?: string;
}

/** 가로 스크롤 목록 (넘치는 방향에만 화살표) */
export function HorizontalScroller({ children, previousLabel, nextLabel, focusedIndex, gapClassName = "gap-6" }: HorizontalScrollerProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateArrows = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const hiddenRightWidth = list.scrollWidth - list.clientWidth - list.scrollLeft;
    setCanScrollPrevious(list.scrollLeft > SCROLL_EDGE_TOLERANCE_PIXELS);
    setCanScrollNext(hiddenRightWidth > SCROLL_EDGE_TOLERANCE_PIXELS);
  }, []);

  // 처음과 폭 변화 때 화살표 갱신
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(updateArrows);
    observer.observe(list);
    return () => observer.disconnect();
  }, [updateArrows, children]);

  // 선택 항목이 가려져 있으면 줄만 이동 (페이지 세로 위치는 유지)
  useEffect(() => {
    const list = listRef.current;
    const item = focusedIndex === undefined ? undefined : (list?.children[focusedIndex] as HTMLElement | undefined);
    if (!list || !item) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (itemRect.left < listRect.left) {
      list.scrollBy({ left: itemRect.left - listRect.left, behavior: "smooth" });
    } else if (itemRect.right > listRect.right) {
      list.scrollBy({ left: itemRect.right - listRect.right, behavior: "smooth" });
    }
  }, [focusedIndex]);

  const scrollPage = (direction: 1 | -1) => {
    const list = listRef.current;
    list?.scrollBy({ left: direction * list.clientWidth * SCROLL_PAGE_RATIO, behavior: "smooth" });
  };

  const arrows = [
    { isShown: canScrollPrevious, label: previousLabel, direction: -1 as const, className: "left-1" },
    { isShown: canScrollNext, label: nextLabel, direction: 1 as const, className: "right-1" },
  ];

  return (
    <div className="relative -mb-8">
      <ol ref={listRef} onScroll={updateArrows} className={joinClassNames("-mx-3 flex snap-x scroll-px-3 overflow-x-auto px-3 pb-8", gapClassName)}>
        {children}
      </ol>
      {arrows
        .filter((arrow) => arrow.isShown)
        .map((arrow) => (
          <button
            key={arrow.direction}
            type="button"
            aria-label={arrow.label}
            onClick={() => scrollPage(arrow.direction)}
            className={joinClassNames(
              "absolute top-1/2 flex size-11 -translate-y-1/2 animate-fade cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text shadow-float hover:border-brand hover:text-brand",
              arrow.className,
            )}
          >
            <Icon name="chevronRight" className={joinClassNames("size-5", arrow.direction === -1 && "rotate-180")} />
          </button>
        ))}
    </div>
  );
}
