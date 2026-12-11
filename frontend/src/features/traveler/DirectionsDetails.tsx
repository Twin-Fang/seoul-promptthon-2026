import { formatDistance } from "@/core/seoulitFormatters";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon, type IconName } from "@/design/components/Icon";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { TransitCard, TransitKind } from "./toTransitCards";

const ICON_NAME_BY_TRANSIT_KIND: Record<TransitKind, IconName> = {
  subway: "train",
  bus: "bus",
  bike: "bicycle",
  parking: "parking",
};

// 카드 하나에 보이는 도착 줄 수 (시안 2줄, 나머지는 전체 데이터)
const MAXIMUM_ARRIVAL_ROW_COUNT = 2;

// 머리 알약 아이콘 크기 (Figma SF Symbol 폭: 지하철 19, 버스 23, 따릉이 31, 주차 20 / 높이 19)
const ICON_SIZE_CLASS_BY_TRANSIT_KIND: Record<TransitKind, string> = {
  subway: "h-4.75 w-4.75",
  bus: "h-4.75 w-5.75",
  bike: "h-4.75 w-7.75",
  parking: "h-4.75 w-5",
};

// 서울시가 보낸 버스 유형이 있을 때만 그 유형의 노선색을 사용한다.
const BUS_ROUTE_TONE: Record<string, string> = {
  간선: "bg-bus-trunk text-on-photo",
  지선: "bg-bus-village text-on-photo",
  마을: "bg-bus-village text-on-photo",
  광역: "bg-bus-wide text-on-photo",
  순환: "bg-bus-circular text-field-on-photo-text",
};

/** "가는 방법" 카드에는 도착과 수용량을 각 수단에 맞는 단위로 보여 준다. */
export function DirectionsDetails({ cards, messages }: { cards: TransitCard[]; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const factMessages = getPlaceFactMessages(messages.uiLanguage);
  const toKindText = (kind: TransitKind) =>
    kind === "parking" ? resultMessages.parkingTitle : messages.nearbyFacilityTypeText[kind];

  // 수단별 가장 가까운 첫 카드만 바로 보임 (시안 4칸)
  const primaryCards = cards.filter((card, cardIndex) => cards.findIndex((other) => other.kind === card.kind) === cardIndex);
  const otherCards = cards.filter((card) => !primaryCards.includes(card));
  const toCardList = (listedCards: TransitCard[]) => (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {listedCards.map((card, cardIndex) => {
        const details = [
          card.lineNames?.join(", "),
          card.exitNumber &&
            [resultMessages.formatExit(card.exitNumber), card.exitDistanceMeters !== undefined && formatDistance(card.exitDistanceMeters)]
              .filter(Boolean)
              .join(" "),
          card.walkMinutes !== null
            ? messages.formatWalkMinutes(card.walkMinutes)
            : card.distanceMeters !== null && formatDistance(card.distanceMeters),
          card.parkingFee,
        ].filter(Boolean);
        const count = card.kind === "bike" ? card.availableBikes : card.parkedCount;
        const capacity = card.kind === "bike" ? card.bikeCapacity : card.parkingCapacity;
        const formatCount = card.kind === "bike" ? resultMessages.formatBikeCount : resultMessages.formatParkingCount;
        return (
          <li key={`${card.kind}-${card.name}-${cardIndex}`} className="flex min-h-91.25 flex-col items-start rounded-field bg-surface-muted p-6">
            {/* 머리 알약: 흰 알약 + 아이콘 + 수단 이름 */}
            <p className="flex items-center gap-2 rounded-full bg-surface px-5.75 py-3.5 text-base leading-none font-semibold tracking-compact text-text">
              <Icon name={ICON_NAME_BY_TRANSIT_KIND[card.kind]} className={`${ICON_SIZE_CLASS_BY_TRANSIT_KIND[card.kind]} text-tag-teal`} />
              {toKindText(card.kind)}
            </p>
            <p className="mt-5 flex flex-wrap items-center gap-2 font-display text-subhead font-bold tracking-heading break-words text-text">
              {card.lineNumbers.map((lineNumber) => (
                <span
                  key={lineNumber}
                  style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
                  className="flex size-5.5 items-center justify-center rounded-full text-base leading-none font-semibold text-on-photo"
                >
                  {lineNumber}
                </span>
              ))}
              {card.name}
            </p>
            {details.length > 0 && <p className="mt-4 text-lg leading-none font-medium tracking-compact text-text">{details.join(", ")}</p>}
            {(card.stopNumber || card.address) && (
              <p className="mt-3 text-base break-words text-text-subtitle">
                {[card.stopNumber && `${factMessages.stopNumberLabel} ${card.stopNumber}`, card.address].filter(Boolean).join(" · ")}
              </p>
            )}
            {(count !== undefined || capacity !== undefined) && (
              <p className="mt-13.75 flex flex-wrap items-baseline gap-1.5 tracking-heading text-text">
                {count !== undefined && <strong className="text-metric font-bold tabular-nums">{formatCount(count)}</strong>}
                {capacity !== undefined && <span className="text-subhead font-light">{count !== undefined && "/ "}{formatCount(capacity)}</span>}
              </p>
            )}
            {card.rows.length > 0 && (
              <ul className="mt-6 flex w-full flex-col gap-2">
                {card.rows.slice(0, MAXIMUM_ARRIVAL_ROW_COUNT).map((row, rowIndex) => (
                  <li key={rowIndex} className="flex min-h-14 items-center justify-between gap-3 rounded-notice bg-surface px-5 text-base leading-none tracking-compact">
                    {card.kind === "bus" && row.label ? (
                      <span className="-ml-2 flex shrink-0 items-center gap-3">
                        <span className={`flex h-8 min-w-19 shrink-0 items-center justify-center rounded-sm px-2 font-medium ${BUS_ROUTE_TONE[row.routeType ?? ""] ?? "bg-surface-muted text-text"}`}>
                          {row.label}
                        </span>
                        {row.routeType && <span className="font-medium whitespace-nowrap text-text-subtitle">{row.routeType}</span>}
                      </span>
                    ) : (
                      <span className="min-w-0 font-medium break-keep text-text-subtitle">{row.label}</span>
                    )}
                    <span className="flex min-w-0 flex-col items-end gap-1 py-2 text-right">
                      <span className="font-semibold break-keep text-text">{row.valueText}</span>
                      {row.directionText && <span className="text-xs text-text-subtitle">{factMessages.formatToward(row.directionText)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {/* 출처 줄: 모든 카드 맨 아래 같은 높이 (재단 공식 정보에서 온 카드는 공식 출처) */}
            <p className="mt-auto pt-8 text-base leading-none tracking-compact text-text-subtitle">
              {card.isOfficialSource ? resultMessages.officialTransitSourceText : resultMessages.transitSourceText[card.kind]}
            </p>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-6">
      {toCardList(primaryCards)}
      {otherCards.length > 0 && (
        <Collapsible summary={resultMessages.formatMoreTransit(otherCards.length)}>
          <div className="pt-4">{toCardList(otherCards)}</div>
        </Collapsible>
      )}
    </div>
  );
}
