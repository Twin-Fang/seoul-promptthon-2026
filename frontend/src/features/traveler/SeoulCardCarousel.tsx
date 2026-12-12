"use client";

import { useCallback, useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import { findNextReadyCardIndex, isSeoulCardReady } from "./seoulCardRotation";
import { SeoulCardSlide } from "./SeoulCardSlide";
import { toPlaceDotClassName } from "./toPlaceSource";
import { toSeoulCardPeriod } from "./toSeoulCardPeriod";
import { useIsMotionReduced } from "./useIsMotionReduced";

interface SeoulCardCarouselProps {
  cards: SeoulCard[];
  uiLanguage: UiLanguage;
  messages: WaitingMessages;
}

// 한 장을 보여 주는 시간
const CARD_INTERVAL_MILLISECONDS = 3_000;

/** 카드 아래 한 줄: 행사는 기간, 가볼 만한 곳은 분류 이름 | 장소 (없는 칸은 건너뜀) */
function toCardMetaParts(card: SeoulCard, uiLanguage: UiLanguage, messages: WaitingMessages): string[] {
  const leadingText =
    card.type === "EVENT"
      ? toSeoulCardPeriod(card.startsOn, card.endsOn, uiLanguage, messages.yearRoundText)
      : messages.cardKindLabels[card.type];
  return [leadingText, card.venue].filter((text): text is string => text !== null && text !== "");
}

/** 기다리는 동안 넘겨 보는 서울 소식 사진 카드(시안 236:978): 사진을 모두 미리 받고 준비된 카드끼리 겹쳐 전환, 아래 점 알약 (점을 누르면 그 카드부터 다시) */
export function SeoulCardCarousel({ cards, uiLanguage, messages }: SeoulCardCarouselProps) {
  // 보여 주려는 카드 (점에 표시)
  const [cardIndex, setCardIndex] = useState(0);
  // 실제로 보이는 카드 (사진이 준비되기 전에는 앞 카드를 유지, 첫 카드 전에는 null)
  const [visibleIndex, setVisibleIndex] = useState<number | null>(null);
  // 받기가 끝난 사진 (성공·실패 공통)
  const [settledImageUrls, setSettledImageUrls] = useState<ReadonlySet<string>>(new Set());
  const [failedImageUrls, setFailedImageUrls] = useState<ReadonlySet<string>>(new Set());
  const isMotionReduced = useIsMotionReduced();
  const cardCount = cards.length;
  // 언어 전환으로 장수가 바뀌어도 범위 안에서 읽음
  const activeIndex = cardCount === 0 ? 0 : cardIndex % cardCount;

  if (cardCount > 0 && visibleIndex !== activeIndex && isSeoulCardReady(cards[activeIndex], settledImageUrls)) {
    setVisibleIndex(activeIndex);
  }

  // 움직임 줄이기 설정이면 자동으로 넘기지 않음 (점으로만 이동)
  useEffect(() => {
    if (cards.length === 0 || isMotionReduced) {
      return;
    }
    const timerId = window.setTimeout(
      () => setCardIndex(findNextReadyCardIndex(cards, activeIndex, settledImageUrls)),
      CARD_INTERVAL_MILLISECONDS,
    );
    return () => window.clearTimeout(timerId);
  }, [activeIndex, cards, isMotionReduced, settledImageUrls]);

  const handleImageSettled = useCallback((imageUrl: string, hasFailed: boolean) => {
    if (hasFailed) {
      setFailedImageUrls((urls) => new Set([...urls, imageUrl]));
    }
    setSettledImageUrls((urls) => new Set([...urls, imageUrl]));
  }, []);

  // 카드가 오기 전에도 같은 크기의 빈 판을 둬 화면 구도가 흔들리지 않음
  if (cardCount === 0) {
    return <div aria-hidden className="h-120 w-full rounded-field bg-surface-muted lg:h-193.5" />;
  }

  return (
    <section className="flex flex-col items-center gap-6">
      <div className="relative isolate h-120 w-full overflow-hidden rounded-field bg-surface-muted text-on-photo lg:h-193.5">
        {cards.map((card, slideIndex) => (
          <SeoulCardSlide
            key={`${card.type}-${card.name}`}
            card={card}
            metaParts={toCardMetaParts(card, uiLanguage, messages)}
            fallbackClassName={toPlaceDotClassName(slideIndex)}
            isVisible={slideIndex === visibleIndex}
            hasImageFailed={card.imageUrl !== null && failedImageUrls.has(card.imageUrl)}
            onImageSettled={handleImageSettled}
          />
        ))}
      </div>
      <div className="flex h-14.5 min-w-33 items-center justify-center gap-2.5 rounded-full bg-surface-strong px-6">
        {cards.map((dotCard, dotIndex) => (
          <button
            key={`${dotCard.type}-${dotCard.name}`}
            type="button"
            aria-label={messages.formatCardDotLabel(dotIndex + 1)}
            aria-current={dotIndex === activeIndex ? "true" : undefined}
            onClick={() => setCardIndex(dotIndex)}
            className="-m-1.5 flex cursor-pointer items-center justify-center p-1.5"
          >
            <span
              className={joinClassNames(
                "rounded-full transition-all duration-(--seoulit-duration-slow) ease-spring",
                dotIndex === activeIndex ? "size-4 bg-brand" : "size-3 bg-surface",
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
