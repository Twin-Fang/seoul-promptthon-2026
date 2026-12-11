import { formatDistance } from "@/core/seoulitFormatters";
import { Icon, type IconName } from "@/design/components/Icon";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { TransitCard, TransitKind } from "./toTransitCards";

const ICON_NAME_BY_TRANSIT_KIND: Record<TransitKind, IconName> = {
  subway: "train",
  bus: "bus",
  bike: "signpost",
  parking: "signpost",
};

/** "가는 방법" 4열 카드: 수단 칩 > 노선 배지+이름 > 출구·도보 > 도착 정보 > 출처 */
export function DirectionsDetails({ cards, messages }: { cards: TransitCard[]; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const toKindText = (kind: TransitKind) =>
    kind === "parking" ? resultMessages.parkingTitle : messages.nearbyFacilityTypeText[kind];

  return (
    <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, cardIndex) => {
        const details = [
          card.exitNumber && resultMessages.formatExit(card.exitNumber),
          card.walkMinutes !== null
            ? messages.formatWalkMinutes(card.walkMinutes)
            : card.distanceMeters !== null && formatDistance(card.distanceMeters),
          card.parked && resultMessages.formatParked(card.parked.parkedCount, card.parked.capacity),
          card.availableBikes !== undefined && resultMessages.formatBikes(card.availableBikes),
        ].filter(Boolean);
        return (
          <li key={`${card.kind}-${card.name}-${cardIndex}`} className="flex flex-col items-start gap-2 rounded-field bg-surface-muted p-5 sm:p-6">
            <p className="flex items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-text">
              <Icon name={ICON_NAME_BY_TRANSIT_KIND[card.kind]} className="size-4.5 text-tag-teal" />
              {toKindText(card.kind)}
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 font-display text-lead font-semibold break-words text-text">
              {card.lineNumbers.map((lineNumber) => (
                <span
                  key={lineNumber}
                  style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
                  className="flex size-5.5 items-center justify-center rounded-full text-xs font-bold text-on-photo"
                >
                  {lineNumber}
                </span>
              ))}
              {card.name}
            </p>
            {details.length > 0 && <p className="text-base font-medium text-text">{details.join(", ")}</p>}
            {card.rows.length > 0 && (
              <ul className="mt-2 flex w-full flex-col gap-2">
                {card.rows.map((row, rowIndex) => (
                  <li key={rowIndex} className="flex justify-between gap-3 rounded-button bg-surface px-5 py-4 text-sm">
                    <span className="min-w-0 break-words text-text-muted">{row.label}</span>
                    <span className="shrink-0 font-semibold text-text">{row.valueText}</span>
                  </li>
                ))}
              </ul>
            )}
            {card.isLive && (
              <p className="pt-6 text-sm text-text-muted">{resultMessages.transitSourceText[card.kind]}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
