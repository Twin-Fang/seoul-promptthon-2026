"use client";

import { OpeningHoursText } from "./OpeningHoursText";
import { useState } from "react";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { toPlacePagePath } from "@/core/routes";
import { toMapSearchUrl } from "@/core/toMapSearchUrl";
import { toSafeExternalUrl } from "@/core/toSafeExternalUrl";
import { HorizontalScroller } from "@/design/components/HorizontalScroller";
import { cardButtonClassName, cardPlainButtonClassName, PlaceCardPhoto } from "@/features/shared/PlaceCardPhoto";
import { CARD_ACTIONS_LAYER_CLASS_NAME, CARD_LINK_FOCUS_CLASS_NAME, CardTitleLink } from "@/features/shared/CardTitleLink";
import { SaveButton } from "@/features/shared/SaveButton";
import { listFoldMessages } from "@/i18n/listFoldMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { RawDataList } from "./RawDataList";
import { SourceTag } from "./SourceTag";
import { toPlaceDotClassName } from "./toPlaceSource";
import type { ResultCard } from "./toResultCards";
import { toSavedPlaceCategory } from "./toSavedPlaceCategory";

interface PlaceCardsProps {
  cards: ResultCard[];
  messages: TravelerMessages;
}

interface SpotCardRowProps extends PlaceCardsProps {
  // 상세 정보 버튼: 가볼 만한 곳만 (행사는 지도 버튼만)
  isDetailButtonShown: boolean;
}

// 카드 사진 위 하트 (사진 위에서는 테두리 없음)
function CardSaveButton({ card, messages }: { card: ResultCard; messages: TravelerMessages }) {
  return (
    <SaveButton
      placeName={card.title}
      placeId={card.place?.id}
      category={toSavedPlaceCategory(card.iconName)}
      label={getResultMessages(messages.uiLanguage).savePlaceLabel}
      details={{
        label: card.label,
        labelLanguage: messages.uiLanguage,
        imageUrl: card.imageUrl ?? null,
        source: card.place?.source ?? null,
        placeMentionId: null,
        placeOriginKind: "NEARBY",
      }}
      className="absolute right-6 bottom-6 border-0"
    />
  );
}

/** 카드 > 장소 페이지 주소 (식별자가 없는 카드는 null: 링크가 아님) */
export const toCardPlacePagePath = (card: ResultCard) => (card.place?.id ? toPlacePagePath(card.place.id) : null);

// 카드 아래 행동: 상세 정보(장소 페이지 새 탭, 시안은 가볼 만한 곳만), 홈페이지, 지도
export function CardActions({
  card,
  messages,
  isDetailButtonShown = true,
}: {
  card: ResultCard;
  messages: TravelerMessages;
  isDetailButtonShown?: boolean;
}) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const linkUrl = toSafeExternalUrl(card.linkUrl ?? null);
  const placePagePath = toCardPlacePagePath(card);
  return (
    <span className={joinClassNames("flex flex-wrap gap-2", CARD_ACTIONS_LAYER_CLASS_NAME)}>
      {placePagePath !== null && isDetailButtonShown && (
        <a
          href={placePagePath}
          target="_blank"
          rel="noopener noreferrer"
          className={`${cardButtonClassName} bg-brand text-on-photo hover:bg-accent-hover`}
        >
          {resultMessages.viewDetailLabel}
        </a>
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

// 시안 줄 높이: 제목 24, 본문 16
const cardTitleClassName = "font-display text-subhead leading-none font-semibold tracking-heading break-words text-text line-clamp-2";
// 카드에 보일 영업시간 최대 줄 수 (전체는 장소 페이지)
const MAXIMUM_OPENING_HOURS_CARD_LINES = 2;
const cardTextClassName = "text-base leading-none break-words text-text-subtle";

/** 가볼 만한 곳, 행사와 문화: 가로 줄 사진 카드 460 (넘치면 화살표) */
export function SpotCardRow({ cards, messages, isDetailButtonShown }: SpotCardRowProps) {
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
          className={joinClassNames(
            "flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-field bg-surface-muted sm:w-96 2xl:w-115",
            CARD_LINK_FOCUS_CLASS_NAME,
          )}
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
            <CardTitleLink href={toCardPlacePagePath(card)} className={cardTitleClassName}>
              {card.title}
            </CardTitleLink>
            {card.description && <p className={cardTextClassName}>{card.description}</p>}
            <span className="mt-1 empty:hidden">
              <SourceTag source={card.place?.source} messages={messages} appearance="chip" />
            </span>
            <div className="w-full empty:hidden">
              <RawDataList data={card.rawData} messages={messages} />
            </div>
            <span className="mt-auto pt-3">
              <CardActions card={card} messages={messages} isDetailButtonShown={isDetailButtonShown} />
            </span>
          </div>
        </li>
      ))}
    </HorizontalScroller>
  );
}

// 이 개수를 넘으면 목록을 접어서 보여줌
const FOLDABLE_FOOD_CARD_COUNT = 6;

/** 맛집·카페: 2열 가로형 카드 (왼쪽 사진, 오른쪽 정보, 좁은 화면은 세로) */
export function FoodCardList({ cards, messages }: PlaceCardsProps) {
  // 6개 넘으면 처음엔 앞 3줄 + 4번째 줄 일부만 보이고 아래로 흐려짐(펼치면 전부)
  const [isExpanded, setIsExpanded] = useState(false);
  const isFoldable = cards.length > FOLDABLE_FOOD_CARD_COUNT;
  const isFolded = isFoldable && !isExpanded;
  const foldMessages = listFoldMessages[messages.uiLanguage];
  return (
    <div className={joinClassNames("relative", isFoldable && "pb-14")}>
      <div className={joinClassNames("relative", isFolded && "max-h-244 overflow-hidden")}>
        <FoodCardItems cards={cards} messages={messages} />
        {isFolded && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-19 bg-linear-to-b from-transparent to-canvas" />}
      </div>
      {isFoldable && (
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? foldMessages.collapseLabel : foldMessages.expandLabel}
          onClick={() => setIsExpanded(!isExpanded)}
          className="absolute bottom-0 left-1/2 flex size-18.5 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-canvas text-text shadow-float transition-transform duration-(--seoulit-duration-fast) hover:scale-105 active:scale-95"
        >
          <Icon name="chevronDown" className={joinClassNames("size-7 transition-transform", isExpanded && "rotate-180")} />
        </button>
      )}
    </div>
  );
}

function FoodCardItems({ cards, messages }: PlaceCardsProps) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {cards.map((card, cardIndex) => (
        <li
          key={`${card.title}-${cardIndex}`}
          className={joinClassNames("flex flex-col overflow-hidden rounded-field bg-surface-muted p-1 sm:flex-row", CARD_LINK_FOCUS_CLASS_NAME)}
        >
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
            <CardTitleLink href={toCardPlacePagePath(card)} className={cardTitleClassName}>
              {card.title}
            </CardTitleLink>
            <OpeningHoursText openingHoursText={card.place?.openingHours} maximumLineCount={MAXIMUM_OPENING_HOURS_CARD_LINES} className={cardTextClassName} />
            {card.description && <p className={cardTextClassName}>{card.description}</p>}
            <span className="mt-1 empty:hidden">
              <SourceTag source={card.place?.source} messages={messages} appearance="chip" />
            </span>
            <span className="mt-auto self-end pt-3">
              <CardActions card={card} messages={messages} isDetailButtonShown={false} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
