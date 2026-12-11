"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatTimestampText } from "@/core/timelineMath";
import { joinClassNames } from "@/design/joinClassNames";
import type { PlaceMoment } from "./toPlaceMoment";

// 사유 카드 폭(w-72)과 화면 끝 여백
const CARD_WIDTH_PIXELS = 288;
const VIEWPORT_MARGIN_PIXELS = 8;

interface PlaceMomentDotProps {
  placeName: string;
  moment: PlaceMoment;
  dotClassName: string;
  isSelected: boolean;
  isPending: boolean;
  reasonTitle: string;
  onSelected: () => void;
}

/** 타임라인 점: 처음 나온 시각 + 올리면 장면과 찾은 사유 카드 */
export function PlaceMomentDot({
  placeName,
  moment,
  dotClassName,
  isSelected,
  isPending,
  reasonTitle,
  onSelected,
}: PlaceMomentDotProps) {
  // 카드를 띄울 화면 좌표 (null 이면 닫힘)
  const [cardPosition, setCardPosition] = useState<{ top: number; left: number } | null>(null);
  const hasReason = Boolean(moment.evidence || moment.seenSummary || moment.imageSource);

  // 스크롤하면 위치가 어긋나므로 닫기 (카드 줄의 가로 스크롤 포함)
  useEffect(() => {
    if (cardPosition === null) return;
    const closeCard = () => setCardPosition(null);
    window.addEventListener("scroll", closeCard, true);
    return () => window.removeEventListener("scroll", closeCard, true);
  }, [cardPosition]);

  const openCard = (anchor: HTMLElement) => {
    if (!hasReason) return;
    const anchorRect = anchor.getBoundingClientRect();
    const centeredLeft = anchorRect.left + anchorRect.width / 2 - CARD_WIDTH_PIXELS / 2;
    const maximumLeft = window.innerWidth - CARD_WIDTH_PIXELS - VIEWPORT_MARGIN_PIXELS;
    setCardPosition({
      top: anchorRect.bottom,
      left: Math.max(VIEWPORT_MARGIN_PIXELS, Math.min(centeredLeft, maximumLeft)),
    });
  };

  const timeText = moment.startSeconds === null ? null : formatTimestampText(moment.startSeconds);

  return (
    <button
      type="button"
      aria-label={[placeName, timeText, moment.evidence].filter(Boolean).join(", ")}
      onClick={onSelected}
      onMouseEnter={(event) => openCard(event.currentTarget)}
      onMouseLeave={() => setCardPosition(null)}
      onFocus={(event) => openCard(event.currentTarget)}
      onBlur={() => setCardPosition(null)}
      className="group relative flex h-16 w-full cursor-pointer flex-col items-center justify-end"
    >
      {timeText && (
        <span
          className={joinClassNames(
            "text-base font-semibold tabular-nums",
            isSelected ? "text-brand" : "text-text-muted",
          )}
        >
          {timeText}
        </span>
      )}
      <span className="relative flex h-9 w-full items-center justify-center">
        <span className="absolute -inset-x-3 h-1 bg-border" />
        <span
          className={joinClassNames(
            "absolute h-1 w-32 [mask-image:linear-gradient(to_right,transparent,black,transparent)]",
            dotClassName,
          )}
        />
        {isSelected && <span className={joinClassNames("absolute size-9.5 rounded-full blur-lg", dotClassName)} />}
        <span
          className={joinClassNames(
            "relative size-7.5 rounded-full transition-transform duration-(--seoulit-duration-base) group-hover:scale-125",
            isPending && "animate-pulse-dot",
            dotClassName,
          )}
        />
      </span>
      {cardPosition !== null &&
        createPortal(
          <span
            role="tooltip"
            style={cardPosition}
            className="pointer-events-none fixed z-50 flex w-72 animate-rise flex-col gap-3 rounded-panel border border-border bg-surface p-4 text-left shadow-float"
          >
            {moment.imageSource && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={moment.imageSource}
                alt=""
                className="aspect-video w-full rounded-field object-cover"
              />
            )}
            <span className="flex items-center gap-2">
              <span className={joinClassNames("size-2.5 shrink-0 rounded-full", dotClassName)} />
              <span className="min-w-0 text-base font-semibold break-words text-text">{placeName}</span>
              {timeText && (
                <span className="ml-auto font-mono text-sm text-text-muted tabular-nums">{timeText}</span>
              )}
            </span>
            <span className="label-caps">{reasonTitle}</span>
            {moment.visibleTexts.length > 0 && (
              <span className="line-clamp-2 text-sm font-semibold break-words text-text">
                {moment.visibleTexts.join(" · ")}
              </span>
            )}
            {moment.seenSummary && <span className="text-sm break-words text-text">{moment.seenSummary}</span>}
            {moment.evidence && (
              <span className="text-sm break-words text-text-muted">“{moment.evidence}”</span>
            )}
          </span>,
          document.body,
        )}
    </button>
  );
}
