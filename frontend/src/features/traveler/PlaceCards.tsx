"use client";

import { useState } from "react";
import type { SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { useSavedPlaceSync } from "@/core/useSavedPlaceSync";
import { useSavedPlaces } from "@/core/useSavedPlaces";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { toPlaceDotClassName } from "./toPlaceSource";
import { RawDataList } from "./RawDataList";
import { toSavedPlaceCategory } from "./toSavedPlaceCategory";
import { PlaceDetailDialog } from "./PlaceDetailDialog";
import { SourceTag } from "./SourceTag";
import type { ResultCard } from "./toResultCards";

interface PlaceCardsProps {
  cards: ResultCard[];
  messages: TravelerMessages;
}

// 저장 하트: 카드는 사진 오른쪽 아래, 상세는 제목 오른쪽 (누르면 서버에도 반영)
export function SaveButton({
  placeName,
  category,
  label,
  className = "absolute right-3 bottom-3",
}: {
  placeName: string;
  category: SavedPlaceCategory;
  label: string;
  className?: string;
}) {
  const { isSavedPlace, toggleSavedPlace } = useSavedPlaces();
  const isSaved = isSavedPlace(placeName);
  useSavedPlaceSync(placeName, category, isSaved);
  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={`${label}: ${placeName}`}
      onClick={() => toggleSavedPlace(placeName)}
      className={joinClassNames(
        "z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-surface text-brand shadow-float transition-transform duration-(--seoulit-duration-base) hover:scale-110",
        className,
      )}
    >
      <Icon name="heart" isFilled={isSaved} className="size-5" />
    </button>
  );
}

function CardSaveButton({ card, label }: { card: ResultCard; label: string }) {
  return <SaveButton placeName={card.title} category={toSavedPlaceCategory(card.iconName)} label={label} />;
}

function MapLink({ placeName, messages }: { placeName: string; messages: TravelerMessages }) {
  return (
    <a
      href={toMapSearchUrl(placeName, messages.uiLanguage)}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-button bg-surface px-5 py-2.5 text-sm font-semibold text-text hover:text-brand"
    >
      {getResultMessages(messages.uiLanguage).viewOnMapLabel}
    </a>
  );
}

// 사진 자리: 출처 사진, 없거나 불러오기에 실패하면 순서 색 판 + 분류 아이콘
function CardVisual({ card, cardIndex }: { card: ResultCard; cardIndex: number }) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const { imageUrl } = card;
  if (imageUrl && imageUrl !== failedImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
      <img
        src={imageUrl}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedImageUrl(imageUrl)}
        className="absolute inset-0 size-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden
      className={joinClassNames("flex size-full items-center justify-center text-on-photo", toPlaceDotClassName(cardIndex))}
    >
      <Icon name={card.iconName} className="size-10" />
    </span>
  );
}

// 카드 아래 행동: 자세히 보기(상세 창), 지도
export function CardActions({ card, messages }: { card: ResultCard; messages: TravelerMessages }) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const linkUrl = toSafeExternalUrl(card.linkUrl ?? null);
  return (
    <span className="flex flex-wrap gap-2">
      {card.place && (
        <>
          <button
            type="button"
            onClick={() => setIsDetailOpen(true)}
            className="cursor-pointer rounded-button bg-surface px-5 py-2.5 text-sm font-semibold text-text hover:text-brand"
          >
            {getResultMessages(messages.uiLanguage).viewDetailLabel}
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
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-button bg-surface px-5 py-2.5 text-sm font-semibold text-text hover:text-brand"
        >
          {getResultMessages(messages.uiLanguage).detailLabels.homepage}
        </a>
      )}
      <MapLink placeName={card.title} messages={messages} />
    </span>
  );
}

const labelChipClassName = "rounded-full bg-surface px-4 py-1.5 text-sm font-semibold text-text";

/** 가볼 만한 곳, 행사와 문화: 가로 줄 사진 카드 (넘치면 화살표) */
export function SpotCardRow({ cards, messages }: PlaceCardsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  return (
    <HorizontalScroller
      previousLabel={resultMessages.previousPlacesLabel}
      nextLabel={resultMessages.nextPlacesLabel}
    >
      {cards.map((card, cardIndex) => (
        <li
          key={`${card.title}-${cardIndex}`}
          className="flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-field bg-surface-muted lg:w-[calc((100%-4.5rem)/3.8)]"
        >
          <div className="relative aspect-[3/2]">
            <CardVisual card={card} cardIndex={cardIndex} />
            {/* 사진 아래쪽이 카드 바탕으로 스며듦 */}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-surface-muted to-transparent" />
            <span className={joinClassNames("absolute top-3 left-3", labelChipClassName)}>{card.label}</span>
            <CardSaveButton card={card} label={resultMessages.savePlaceLabel} />
          </div>
          <div className="flex flex-1 flex-col items-start gap-2 p-5">
            <p className="font-display text-lead font-semibold break-words text-text">{card.title}</p>
            <p className="text-sm break-words text-text-muted">{card.description}</p>
            <SourceTag source={card.place?.source} messages={messages} />
            <div className="w-full">
              <RawDataList data={card.rawData} messages={messages} />
            </div>
            <span className="mt-auto pt-2">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </HorizontalScroller>
  );
}

/** 맛집·카페: 2열 가로형 카드 (왼쪽 사진, 오른쪽 정보) */
export function FoodCardList({ cards, messages }: PlaceCardsProps) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className="flex overflow-hidden rounded-field bg-surface-muted">
          <div className="relative m-1 w-32 shrink-0 overflow-hidden rounded-field sm:w-72">
            <CardVisual card={card} cardIndex={cardIndex} />
            <span className={joinClassNames("absolute top-3 left-3", labelChipClassName)}>{card.label}</span>
            <CardSaveButton card={card} label={resultMessages.savePlaceLabel} />
          </div>
          <div className="flex min-h-44 min-w-0 flex-1 flex-col items-start gap-2 p-5">
            <p className="font-display text-lead font-semibold break-words text-text">{card.title}</p>
            <p className="text-sm break-words text-text-muted">{card.description}</p>
            <SourceTag source={card.place?.source} messages={messages} />
            <span className="mt-auto self-end">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
