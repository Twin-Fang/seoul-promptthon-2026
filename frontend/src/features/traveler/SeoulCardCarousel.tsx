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

/** 기다리는 동안 넘겨 보는 서울 소식 사진 카드(시안 236:978): 제목·소개·기간|장소, 아래 점 알약 (점을 누르면 그 카드부터 다시) */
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

  // 카드가 오기 전에도 같은 크기의 빈 판을 둬 화면 구도가 흔들리지 않음
  if (cardCount === 0) {
    return <div aria-hidden className="h-120 w-full rounded-field bg-surface-muted lg:h-193.5" />;
  }
  // 언어 전환으로 장수가 바뀌어도 범위 안에서 읽음
  const activeIndex = cardIndex % cardCount;
  const card = cards[activeIndex];
  const imageUrl = card.imageUrl !== null && !failedImageUrls.has(card.imageUrl) ? card.imageUrl : null;

  const metaParts = toCardMetaParts(card, uiLanguage, messages);

  return (
    <section className="flex flex-col items-center gap-6">
      <div
        className={joinClassNames(
          "relative h-120 w-full overflow-hidden rounded-field text-on-photo mask-r-from-85% lg:h-193.5",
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
        {/* 위는 맑게, 아래로 갈수록 검정 80% (글자 받침) */}
        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-photo-shade to-transparent" />
        <div
          key={activeIndex}
          className="relative flex h-full animate-rise flex-col justify-end gap-5 p-6 sm:p-10 lg:p-20"
        >
          <h3 className="text-title font-semibold tracking-heading break-keep lg:text-heading">{card.name}</h3>
          {card.summary !== null && (
            <p className="mt-5 line-clamp-2 max-w-prose text-lg font-medium break-keep lg:text-subhead lg:leading-normal">
              {card.summary}
            </p>
          )}
          {metaParts.length > 0 && (
            <p className="flex items-center gap-2 text-lg font-medium">
              {metaParts.map((metaPart, metaIndex) => (
                <span key={metaPart} className="flex items-center gap-2">
                  {metaIndex > 0 && <span aria-hidden className="h-4.5 w-px bg-on-photo" />}
                  {metaPart}
                </span>
              ))}
            </p>
          )}
        </div>
        {/* 웹사이트 주소가 있는 카드만: 카드 전체를 눌러 새 탭으로 열기 */}
        {card.websiteUrl !== null && (
          <a
            href={card.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={card.name}
            className="absolute inset-0 cursor-pointer"
          />
        )}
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
                "rounded-full",
                dotIndex === activeIndex ? "size-4 bg-brand" : "size-3 bg-surface",
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
