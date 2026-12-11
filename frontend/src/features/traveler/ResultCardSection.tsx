import type { ReactNode } from "react";
import { Icon } from "@/design/components/Icon";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { CardActions } from "./PlaceCards";
import { SourceTag } from "./SourceTag";
import { toResultAnchorId, type ResultSectionId } from "./resultSectionIds";
import type { ResultCard } from "./toResultCards";

interface ResultCardSectionProps {
  sectionId: ResultSectionId;
  title: string;
  // 제목 옆 분홍 개수 (없으면 생략)
  count?: number;
  // 제목 줄 오른쪽 기준 시각
  asideText?: string;
  children: ReactNode;
}

/** 결과 구역 틀: 큰 제목(개수) > 내용 */
export function ResultCardSection({ sectionId, title, count, asideText, children }: ResultCardSectionProps) {
  return (
    <section id={toResultAnchorId(sectionId)} className="flex scroll-mt-32 animate-rise flex-col gap-12">
      <div className="flex flex-wrap items-center gap-4">
        <h2 className="font-display text-feature font-bold! tracking-heading break-keep text-text lg:text-section">{title}</h2>
        {count !== undefined && <span className="font-display text-feature font-bold! tracking-heading text-brand lg:text-section">{count}</span>}
        {/* 기준 시각은 시안대로 제목 아랫선보다 2.25단위 아래 */}
        {asideText && <p className="-mb-2.25 ml-auto self-end text-lg leading-none font-medium tracking-heading text-text-subtitle">{asideText}</p>}
      </div>
      {children}
    </section>
  );
}

/** 카드 격자: 아이콘 알약 > 이름 > 한 줄 설명 */
export function InfoCardGrid({ cards, messages }: { cards: ResultCard[]; messages: TravelerMessages }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, cardIndex) => (
        <li key={`${card.title}-${cardIndex}`} className="flex flex-col overflow-hidden rounded-field bg-surface-muted">
          <div className="flex flex-1 flex-col items-start gap-2 p-4 sm:p-5">
            <p className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-text">
              <Icon name={card.iconName} className="size-4 text-tag-teal" />
              {card.label}
            </p>
            <p className="mt-1 font-display text-lead font-semibold break-words text-text">{card.title}</p>
            <p className="text-sm break-words text-text-muted">{card.description}</p>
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
