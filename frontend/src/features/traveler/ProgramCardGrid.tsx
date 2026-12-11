"use client";

import { CARD_LINK_FOCUS_CLASS_NAME, CardTitleLink } from "@/features/shared/CardTitleLink";
import { joinClassNames } from "@/design/joinClassNames";
import { PlaceCardPhoto } from "@/features/shared/PlaceCardPhoto";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CardActions, toCardPlacePagePath } from "./PlaceCards";
import { SourceTag } from "./SourceTag";
import { toPlaceDotClassName } from "./toPlaceSource";
import type { ResultCard } from "./toResultCards";

/** 프로그램 카드 격자 (시안 576x463, 3열): 사진 칸(고정 높이, 없으면 색 판) > 이름 > 요금 > 일정·장소 > 버튼 (같은 줄 카드는 높이 동일) */
export function ProgramCardGrid({ cards, messages }: { cards: ResultCard[]; messages: TravelerMessages }) {
  const { freeText } = getResultMessages(messages.uiLanguage);
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className={joinClassNames("flex flex-col overflow-hidden rounded-field bg-surface-muted", CARD_LINK_FOCUS_CLASS_NAME)}>
          {/* 사진 없으면 다른 장소 카드와 같은 색 판 + 아이콘 (카드가 쪼그라들지 않게 높이 고정) */}
          <PlaceCardPhoto
            imageUrl={card.imageUrl}
            iconName={card.iconName}
            fallbackClassName={toPlaceDotClassName(cardIndex)}
            chipText={card.label}
            className="h-75"
          >
            {null}
          </PlaceCardPhoto>
          <div className="flex flex-1 flex-col items-start gap-2 p-6">
            <CardTitleLink
              href={toCardPlacePagePath(card)}
              className="font-display text-input leading-6! font-semibold tracking-heading break-words text-text line-clamp-2"
            >
              {card.title}
            </CardTitleLink>
            {card.place?.isFree === true && <p className="text-lead leading-5.5! font-bold tracking-heading text-text">{freeText}</p>}
            <p className="mt-1 text-base break-words tracking-compact text-text-subtitle">{card.description}</p>
            <SourceTag source={card.place?.source} messages={messages} />
            <span className="mt-auto pt-2">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
