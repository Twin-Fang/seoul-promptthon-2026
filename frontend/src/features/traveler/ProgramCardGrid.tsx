"use client";

import { useState } from "react";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CardActions } from "./PlaceCards";
import { SourceTag } from "./SourceTag";
import type { ResultCard } from "./toResultCards";

const PILL_CLASS_NAME =
  "rounded-full bg-surface/60 px-5.75 py-2.25 text-base leading-4 font-semibold tracking-compact text-text backdrop-blur-xl";

/** 사진 칸 (높이 300, 아래로 카드 면에 녹음): 사진이 안 열리면 사진 칸을 없애고 알약만 */
function ProgramPhoto({ card }: { card: ResultCard }) {
  const [isPhotoFailed, setIsPhotoFailed] = useState(false);
  if (!card.imageUrl || isPhotoFailed) {
    return <p className={`mx-6 mt-6 self-start ${PILL_CLASS_NAME} bg-surface!`}>{card.label}</p>;
  }
  return (
    <div className="relative h-75 shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시 */}
      <img src={card.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setIsPhotoFailed(true)} className="size-full object-cover" />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-b from-transparent to-surface-muted" />
      <p className={`absolute top-6 left-6 ${PILL_CLASS_NAME}`}>{card.label}</p>
    </div>
  );
}

/** 프로그램 카드 격자 (시안 576x463, 3열): 사진 > 이름 > 요금 > 일정·장소 (카드 높이는 내용만큼) */
export function ProgramCardGrid({ cards, messages }: { cards: ResultCard[]; messages: TravelerMessages }) {
  const { freeText } = getResultMessages(messages.uiLanguage);
  return (
    <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className="flex flex-col overflow-hidden rounded-field bg-surface-muted">
          <ProgramPhoto card={card} />
          <div className="flex flex-col items-start gap-2 p-6">
            <p className="font-display text-input leading-6! font-semibold tracking-heading break-words text-text">{card.title}</p>
            {card.place?.isFree === true && <p className="text-lead leading-5.5! font-bold tracking-heading text-text">{freeText}</p>}
            <p className="mt-1 text-base break-words tracking-compact text-text-subtitle">{card.description}</p>
            <SourceTag source={card.place?.source} messages={messages} />
            <span className="pt-2">
              <CardActions card={card} messages={messages} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
