"use client";

import { useEffect, useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { joinClassNames } from "@/design/joinClassNames";
import type { WaitingMessages } from "@/i18n/WaitingMessages";
import { toPlaceDotClassName } from "./toPlaceSource";
import { toSeoulCardPeriod } from "./toSeoulCardPeriod";
import { useIsMotionReduced } from "./useIsMotionReduced";

interface SeoulCardCarouselProps {
  cards: SeoulCard[];
  uiLanguage: UiLanguage;
  messages: WaitingMessages;
}

// 한 장을 읽을 시간
const CARD_INTERVAL_MILLISECONDS = 6_000;

/** 카드 글: 행사는 기간·장소, 가볼 만한 곳은 한 줄 소개 */
function CardText({ card, uiLanguage, messages }: { card: SeoulCard; uiLanguage: UiLanguage; messages: WaitingMessages }) {
  if (card.type === "ATTRACTION") {
    return card.summary === null ? null : <p className="line-clamp-3 max-w-prose text-base opacity-90">{card.summary}</p>;
  }
  const metaText = [
    toSeoulCardPeriod(card.startsOn, card.endsOn, uiLanguage, messages.yearRoundText),
    card.venue,
  ]
    .filter((text) => text !== null && text !== "")
    .join(" · ");
  return metaText === "" ? null : <p className="text-sm opacity-80">{metaText}</p>;
}

/** 기다리는 동안 넘겨 보는 서울 소식 사진 카드 (누를 수 없음, 점을 누르면 그 카드부터 다시) */
export function SeoulCardCarousel({ cards, uiLanguage, messages }: SeoulCardCarouselProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [failedImageUrls, setFailedImageUrls] = useState<ReadonlySet<string>>(new Set());
  const isMotionReduced = useIsMotionReduced();
  const cardCount = cards.length;

  // 움직임 줄이기 설정이면 자동으로 넘기지 않음 (점으로만 이동)
  useEffect(() => {
    if (cardCount === 0 || isMotionReduced) {
      return;
    }
    const timerId = window.setTimeout(
      () => setCardIndex((index) => (index + 1) % cardCount),
      CARD_INTERVAL_MILLISECONDS,
    );
    return () => window.clearTimeout(timerId);
  }, [cardIndex, cardCount, isMotionReduced]);

  if (cardCount === 0) {
    return null;
  }
  // 언어 전환으로 장수가 바뀌어도 범위 안에서 읽음
  const activeIndex = cardIndex % cardCount;
  const card = cards[activeIndex];
  const imageUrl = card.imageUrl !== null && !failedImageUrls.has(card.imageUrl) ? card.imageUrl : null;

  return (
    <section className="flex flex-col gap-3">
      <div
        className={joinClassNames(
          "relative h-85 overflow-hidden rounded-card text-on-photo sm:h-95",
          imageUrl === null && toPlaceDotClassName(activeIndex),
        )}
      >
        {imageUrl !== null && (
          // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
          <img
            key={imageUrl}
            src={imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailedImageUrls((urls) => new Set([...urls, imageUrl]))}
            className="absolute inset-0 size-full animate-fade object-cover"
          />
        )}
        <span aria-hidden className="absolute inset-0 bg-linear-to-b from-overlay/20 from-20% to-overlay" />
        <div
          key={activeIndex}
          className="relative flex h-full animate-rise flex-col justify-end gap-2 p-7"
        >
          <span className="self-start rounded-full bg-brand px-3 py-1 text-xs font-bold">
            {messages.cardKindLabels[card.type]}
          </span>
          <h3 className="text-title tracking-tight break-keep">{card.name}</h3>
          <CardText card={card} uiLanguage={uiLanguage} messages={messages} />
        </div>
      </div>
      <div className="flex justify-center">
        {cards.map((dotCard, dotIndex) => (
          <button
            key={`${dotCard.type}-${dotCard.name}`}
            type="button"
            aria-label={messages.formatCardDotLabel(dotIndex + 1)}
            aria-current={dotIndex === activeIndex ? "true" : undefined}
            onClick={() => setCardIndex(dotIndex)}
            className={joinClassNames(
              "flex h-6 cursor-pointer items-center justify-center",
              dotIndex === activeIndex ? "w-9" : "w-6",
            )}
          >
            <span
              className={joinClassNames(
                "h-2 rounded-full",
                dotIndex === activeIndex ? "w-6 bg-accent" : "w-2 bg-border-strong",
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
