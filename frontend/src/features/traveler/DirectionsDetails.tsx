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

// 서울시가 보낸 버스 유형이 있을 때만 그 유형의 노선색을 사용한다.
const BUS_ROUTE_TONE: Record<string, string> = {
  간선: "bg-blue-700 text-white",
  지선: "bg-green-700 text-white",
  마을: "bg-green-700 text-white",
  광역: "bg-red-700 text-white",
  순환: "bg-amber-300 text-slate-900",
};

/** "가는 방법" 카드에는 도착과 수용량을 각 수단에 맞는 단위로 보여 준다. */
export function DirectionsDetails({ cards, messages }: { cards: TransitCard[]; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const toKindText = (kind: TransitKind) =>
    kind === "parking" ? resultMessages.parkingTitle : messages.nearbyFacilityTypeText[kind];

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, cardIndex) => {
        const details = [
          card.exitNumber && resultMessages.formatExit(card.exitNumber),
          card.walkMinutes !== null
            ? messages.formatWalkMinutes(card.walkMinutes)
            : card.distanceMeters !== null && formatDistance(card.distanceMeters),
          card.parkingFee,
        ].filter(Boolean);
        const count = card.kind === "bike" ? card.availableBikes : card.parkedCount;
        const capacity = card.kind === "bike" ? card.bikeCapacity : card.parkingCapacity;
        const formatCount = card.kind === "bike" ? resultMessages.formatBikeCount : resultMessages.formatParkingCount;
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
            {(count !== undefined || capacity !== undefined) && (
              <p className="flex flex-wrap items-baseline gap-2 text-text">
                {count !== undefined && <strong className="text-3xl tabular-nums">{formatCount(count)}</strong>}
                {capacity !== undefined && <span className="text-text-muted">{count !== undefined && "/ "}{formatCount(capacity)}</span>}
              </p>
            )}
            {card.rows.length > 0 && (
              <ul className="mt-2 flex w-full flex-col gap-2">
                {card.rows.map((row, rowIndex) => (
                  <li key={rowIndex} className="flex justify-between gap-3 rounded-button bg-surface px-5 py-4 text-sm">
                    {card.kind === "bus" && row.label ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 font-semibold ${BUS_ROUTE_TONE[row.routeType ?? ""] ?? "bg-surface-muted text-text"}`}>
                          {row.label}
                        </span>
                        {row.routeType && <span className="text-text-muted">{row.routeType}</span>}
                      </span>
                    ) : (
                      <span className="min-w-0 break-words text-text-muted">{row.label}</span>
                    )}
                    <span className="shrink-0 font-semibold text-text">{row.valueText}</span>
                  </li>
                ))}
              </ul>
            )}
            {card.isLive && (
              <p className="mt-auto pt-4 text-sm text-text-muted">{resultMessages.transitSourceText[card.kind]}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
