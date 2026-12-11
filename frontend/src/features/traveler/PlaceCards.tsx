"use client";

import { OpeningHoursText } from "./OpeningHoursText";
import { useState } from "react";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { cardButtonClassName, cardPlainButtonClassName, PlaceCardPhoto } from "@/features/shared/PlaceCardPhoto";
import { SaveButton } from "@/features/shared/SaveButton";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { PlaceDetailDialog } from "./PlaceDetailDialog";
import { RawDataList } from "./RawDataList";
import { SourceTag } from "./SourceTag";
import { toPlaceDotClassName } from "./toPlaceSource";
import type { ResultCard } from "./toResultCards";
import { toSavedPlaceCategory } from "./toSavedPlaceCategory";

interface PlaceCardsProps {
  cards: ResultCard[];
  messages: TravelerMessages;
}

// 카드 사진 위 하트 (사진 위에서는 테두리 없음)
function CardSaveButton({ card, messages }: { card: ResultCard; messages: TravelerMessages }) {
  return (
    <SaveButton
      placeName={card.title}
      category={toSavedPlaceCategory(card.iconName)}
      label={getResultMessages(messages.uiLanguage).savePlaceLabel}
      details={{
        label: card.label,
        labelLanguage: messages.uiLanguage,
        imageUrl: card.imageUrl ?? null,
        source: card.place?.source ?? null,
      }}
      className="absolute right-6 bottom-6 border-0"
    />
  );
}

// 카드 아래 행동: 상세 정보(상세 창), 홈페이지, 지도
export function CardActions({ card, messages }: { card: ResultCard; messages: TravelerMessages }) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const resultMessages = getResultMessages(messages.uiLanguage);
  const linkUrl = toSafeExternalUrl(card.linkUrl ?? null);
  return (
    <span className="flex flex-wrap gap-2">
      {card.place && (
        <>
          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            className={`${cardButtonClassName} bg-brand text-on-photo hover:bg-accent-hover`}
          >
            {resultMessages.viewDetailLabel}
          </button>
          <PlaceDetailDialog
            card={card}
            place={card.place}
            isOpen={isDetailOpen}
            messages={messages}
            onCloseRequested={() => setIsDetailOpen(false)}
          />
        </>
      )}
      {linkUrl !== null && (
        <a href={linkUrl} target="_blank" rel="noopener noreferrer" className={cardPlainButtonClassName}>
          {resultMessages.detailLabels.homepage}
        </a>
      )}
      <a
        href={toMapSearchUrl(card.title, messages.uiLanguage)}
        target="_blank"
        rel="noopener noreferrer"
        className={cardPlainButtonClassName}
      >
        {resultMessages.viewOnMapLabel}
      </a>
    </span>
  );
}

const cardTitleClassName = "font-display text-subhead leading-tight font-semibold tracking-heading break-words text-text";
// 카드에 보일 영업시간 최대 줄 수 (전체는 상세 창)
const MAXIMUM_OPENING_HOURS_CARD_LINES = 2;
const cardTextClassName = "text-base leading-tight break-words text-text-subtle";

/** 가볼 만한 곳, 행사와 문화: 가로 줄 사진 카드 460 (넘치면 화살표) */
export function SpotCardRow({ cards, messages }: PlaceCardsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  return (
    <HorizontalScroller
      previousLabel={resultMessages.previousPlacesLabel}
      nextLabel={resultMessages.nextPlacesLabel}
      gapClassName="gap-4"
    >
      {cards.map((card, cardIndex) => (
        <li
          key={`${card.title}-${cardIndex}`}
          className="flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-field bg-surface-muted sm:w-96 2xl:w-115"
        >
          <PlaceCardPhoto
            imageUrl={card.imageUrl}
            iconName={card.iconName}
            fallbackClassName={toPlaceDotClassName(cardIndex)}
            chipText={card.label}
            className="aspect-[23/15] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-1/4 after:bg-linear-to-t after:from-surface-muted after:to-transparent"
          >
            <CardSaveButton card={card} messages={messages} />
          </PlaceCardPhoto>
          <div className="flex flex-1 flex-col items-start gap-3 p-5 sm:p-6">
            <p className={cardTitleClassName}>{card.title}</p>
            {card.description && <p className={cardTextClassName}>{card.description}</p>}
            <span className="mt-1 empty:hidden">
              <SourceTag source={card.place?.source} messages={messages} appearance="chip" />
            </span>
            <div className="w-full empty:hidden">
              <RawDataList data={card.rawData} messages={messages} />
            </div>
            <span className="mt-auto pt-3">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </HorizontalScroller>
  );
}

/** 맛집·카페: 2열 가로형 카드 (왼쪽 사진, 오른쪽 정보, 좁은 화면은 세로) */
export function FoodCardList({ cards, messages }: PlaceCardsProps) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className="flex flex-col overflow-hidden rounded-field bg-surface-muted p-1 sm:flex-row">
          <PlaceCardPhoto
            imageUrl={card.imageUrl}
            iconName={card.iconName}
            fallbackClassName={toPlaceDotClassName(cardIndex)}
            chipText={card.label}
            className="aspect-[23/15] rounded-button sm:aspect-auto sm:min-h-69 sm:w-56 lg:w-48 xl:w-56 2xl:w-84"
          >
            <CardSaveButton card={card} messages={messages} />
          </PlaceCardPhoto>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-3 p-4 sm:pt-5 sm:pr-5 sm:pb-5 sm:pl-6">
            <p className={cardTitleClassName}>{card.title}</p>
            <OpeningHoursText openingHoursText={card.place?.openingHours} maximumLineCount={MAXIMUM_OPENING_HOURS_CARD_LINES} className={cardTextClassName} />
            {card.description && <p className={cardTextClassName}>{card.description}</p>}
            <span className="mt-1 empty:hidden">
              <SourceTag source={card.place?.source} messages={messages} appearance="chip" />
            </span>
            <span className="mt-auto self-end pt-3">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
