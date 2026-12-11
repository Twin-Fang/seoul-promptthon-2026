"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { formatTimestampText } from "@/core/timelineMath";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { PlaceSceneEvidence } from "./PlaceSceneEvidence";
import type { PlaceMoment } from "./toPlaceMoment";

// 사유 카드 폭(w-72)과 화면 끝 여백
const CARD_WIDTH_PIXELS = 288;
const VIEWPORT_MARGIN_PIXELS = 8;
// 캡처가 있는 카드의 대략 높이 (아래 공간이 모자라면 점 위에 띄움)
const CARD_ESTIMATED_HEIGHT_PIXELS = 360;

/** 점 위치 > 카드 좌표: 가로는 점 가운데(화면 안), 세로는 점 아래 (모자라고 위가 더 넓으면 위) */
function toCardPosition(anchorRect: DOMRect): CSSProperties {
  const centeredLeft = anchorRect.left + anchorRect.width / 2 - CARD_WIDTH_PIXELS / 2;
  const maximumLeft = window.innerWidth - CARD_WIDTH_PIXELS - VIEWPORT_MARGIN_PIXELS;
  const left = Math.max(VIEWPORT_MARGIN_PIXELS, Math.min(centeredLeft, maximumLeft));
  const spaceBelow = window.innerHeight - anchorRect.bottom;
  return spaceBelow < CARD_ESTIMATED_HEIGHT_PIXELS && anchorRect.top > spaceBelow
    ? { left, bottom: window.innerHeight - anchorRect.top }
    : { left, top: anchorRect.bottom };
}

interface PlaceMomentDotProps {
  placeName: string;
  moment: PlaceMoment;
  dotClassName: string;
  isSelected: boolean;
  isPending: boolean;
  messages: TravelerMessages;
  onSelected: () => void;
}

/** 타임라인 점: 처음 나온 시각 + 장면 근거 안내 (마우스 올리기, 누르기, 키보드 이동) */
export function PlaceMomentDot({
  placeName,
  moment,
  dotClassName,
  isSelected,
  isPending,
  messages,
  onSelected,
}: PlaceMomentDotProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cardId = useId();
  // 카드를 띄울 화면 좌표 (null 이면 닫힘)
  const [cardPosition, setCardPosition] = useState<CSSProperties | null>(null);
  const isOpen = cardPosition !== null;
  const hasReason = Boolean(
    moment.evidence || moment.seenSummary || moment.speechText || moment.imageSource || moment.visibleTexts.length,
  );

  const openCard = () => {
    const anchorRect = buttonRef.current?.getBoundingClientRect();
    if (!hasReason || !anchorRect) return;
    setCardPosition(toCardPosition(anchorRect));
  };
  const closeCard = () => setCardPosition(null);

  // 열린 동안: 스크롤(카드 줄 가로 스크롤 포함)하면 점을 따라감, 바깥 누르기·Esc 로 닫기
  useEffect(() => {
    if (!isOpen) return;
    const followAnchor = () => {
      const anchorRect = buttonRef.current?.getBoundingClientRect();
      if (!anchorRect || anchorRect.bottom < 0 || anchorRect.top > window.innerHeight) {
        setCardPosition(null);
        return;
      }
      setCardPosition(toCardPosition(anchorRect));
    };
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!buttonRef.current?.contains(event.target as Node)) setCardPosition(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCardPosition(null);
    };
    window.addEventListener("scroll", followAnchor, true);
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("scroll", followAnchor, true);
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const timeText = moment.startSeconds === null ? null : formatTimestampText(moment.startSeconds);

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={[placeName, timeText].filter(Boolean).join(", ")}
      aria-describedby={isOpen ? cardId : undefined}
      onClick={() => {
        onSelected();
        openCard();
      }}
      // 터치는 click 에서 열기 (가짜 hover 제외)
      onPointerEnter={(event) => event.pointerType === "mouse" && openCard()}
      onPointerLeave={(event) => event.pointerType === "mouse" && closeCard()}
      onFocus={openCard}
      onBlur={closeCard}
      className="group relative flex h-13.5 w-full cursor-pointer flex-col items-center justify-end"
    >
      {timeText && (
        <span
          className={joinClassNames(
            "text-base leading-4 font-semibold tracking-compact tabular-nums",
            isSelected ? "text-brand" : "text-text-subtitle",
          )}
        >
          {timeText}
        </span>
      )}
      <span className="relative mt-2 flex h-7.5 w-full items-center justify-center">
        {/* 고른 점만 빛남 (선 번짐 + 둥근 그림자) */}
        {isSelected && (
          <>
            <span
              className={joinClassNames(
                "absolute h-1 w-28 [mask-image:linear-gradient(to_right,transparent,black,transparent)]",
                dotClassName,
              )}
            />
            <span className={joinClassNames("absolute size-9.5 rounded-full blur-lg", dotClassName)} />
          </>
        )}
        <span
          className={joinClassNames(
            "relative rounded-full transition-[width,height,transform] duration-(--seoulit-duration-base) group-hover:scale-125",
            isSelected ? "size-7.5" : "size-5.5",
            isPending && "animate-pulse-dot",
            dotClassName,
          )}
        />
      </span>
      {cardPosition !== null &&
        createPortal(
          <div
            id={cardId}
            role="tooltip"
            style={cardPosition}
            className="pointer-events-none fixed z-50 flex w-72 animate-rise flex-col gap-3 rounded-panel border border-border bg-surface p-4 text-left shadow-float"
          >
            <PlaceSceneEvidence
              placeName={placeName}
              moment={moment}
              dotClassName={dotClassName}
              messages={messages}
            />
          </div>,
          document.body,
        )}
    </button>
  );
}
