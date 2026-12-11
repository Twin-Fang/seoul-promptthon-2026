import { Collapsible } from "@/design/components/Collapsible";
import { Icon } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { splitVisibleSafetyCards, toSafetyFacilityIconName, type SafetyCard } from "./toSafetyCards";

/** 편의와 안전 카드 격자: 아이콘 알약(종류) > 이름 > 걸어서 N분 · 거리 > 출처 (가는 방법 카드와 같은 모양, 종류마다 가까운 3곳) */
export function SafetyCardGrid({ cards, messages }: { cards: SafetyCard[]; messages: TravelerMessages }) {
  const { formatMoreFacilities } = getResultMessages(messages.uiLanguage);
  const { visibleCards, hiddenCards } = splitVisibleSafetyCards(cards);
  const toCardList = (listedCards: SafetyCard[]) => (
    <ul className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {listedCards.map((card, cardIndex) => (
        <li key={`${card.facilityType}-${card.title}-${cardIndex}`} className="flex flex-col items-start rounded-field bg-surface-muted p-4">
          <p className="flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm leading-none font-semibold tracking-compact text-text">
            <Icon name={toSafetyFacilityIconName(card.facilityType)} className="size-4 text-tag-teal" />
            {card.kindLabel}
          </p>
          <p className="mt-3 font-display text-lg font-bold tracking-heading break-words text-text">{card.title}</p>
          {/* 주소·전화 등은 도움말과 전체 데이터에서 확인 */}
          <p title={[card.detailText, ...card.infoLines].join("\n")} className="mt-1.5 text-sm font-medium tracking-compact text-text">
            {card.detailText}
          </p>
          <p className="pt-3 text-xs leading-none tracking-compact text-text-subtitle">{card.sourceText}</p>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-6">
      {toCardList(visibleCards)}
      {hiddenCards.length > 0 && (
        <Collapsible summary={formatMoreFacilities(hiddenCards.length)}>
          <div className="pt-4">{toCardList(hiddenCards)}</div>
        </Collapsible>
      )}
    </div>
  );
}
