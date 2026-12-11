import { formatDistance } from "@/core/seoulitFormatters";
import { Collapsible } from "@/design/components/Collapsible";
import { Icon, type IconName } from "@/design/components/Icon";
import { listFoldMessages } from "@/i18n/listFoldMessages";
import { getPlaceFactMessages } from "@/i18n/PlaceFactMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { splitTransitCards, type TransitCard, type TransitKind } from "./toTransitCards";

const ICON_NAME_BY_TRANSIT_KIND: Record<TransitKind, IconName> = {
  subway: "train",
  bus: "bus",
  bike: "bicycle",
  parking: "parking",
};

// 카드 하나에 보이는 도착 줄 수 (나머지는 전체 데이터)
const MAXIMUM_ARRIVAL_ROW_COUNT = 2;

// 머리 알약 아이콘 크기 (수단별 가로폭, 높이 통일)
const ICON_SIZE_CLASS_BY_TRANSIT_KIND: Record<TransitKind, string> = {
  subway: "h-4 w-4",
  bus: "h-4 w-5",
  bike: "h-4 w-6",
  parking: "h-4 w-4",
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

  // 첫 줄 대표 카드(지하철 2, 버스 1, 따릉이 1)만 바로 보이고 나머지는 접음
  const { primaryCards, foldedCards: otherCards } = splitTransitCards(cards);
  const toCardList = (listedCards: TransitCard[]) => (
    <ul className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <li key={`${card.kind}-${card.name}-${cardIndex}`} className="flex flex-col items-start rounded-field bg-surface-muted p-4">
            {/* 머리 알약: 흰 알약 + 아이콘 + 수단 이름 */}
            <p className="flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm leading-none font-semibold tracking-compact text-text">
              <Icon name={ICON_NAME_BY_TRANSIT_KIND[card.kind]} className={`${ICON_SIZE_CLASS_BY_TRANSIT_KIND[card.kind]} text-tag-teal`} />
              {toKindText(card.kind)}
            </p>
            {/* 이름 줄: 왼쪽 이름, 오른쪽 대수 (같은 줄) */}
            <div className="mt-3 flex w-full items-start justify-between gap-3">
              <p className="flex min-w-0 flex-wrap items-center gap-2 font-display text-lg font-bold tracking-heading break-words text-text">
                {card.lineNumbers.map((lineNumber) => (
                  <span
                    key={lineNumber}
                    style={{ backgroundColor: `var(--seoulit-subway-line-${lineNumber})` }}
                    className="flex size-5 items-center justify-center rounded-full text-xs leading-none font-semibold text-on-photo"
                  >
                    {lineNumber}
                  </span>
                ))}
                {card.name}
              </p>
              {(count !== undefined || capacity !== undefined) && (
                <p className="flex shrink-0 items-baseline gap-1.5 text-right tracking-heading whitespace-nowrap">
                  {/* 시안: 큰 민트 숫자 + 작고 옅은 총량 */}
                  {count !== undefined && <strong className="text-4xl leading-none font-bold text-tag-teal tabular-nums">{formatCount(count)}</strong>}
                  {capacity !== undefined && <span className="text-lg font-light text-text-subtitle">{count !== undefined && "/ "}{formatCount(capacity)}</span>}
                </p>
              )}
            </div>
            {details.length > 0 && <p className="mt-1.5 text-sm font-medium tracking-compact text-text">{details.join(", ")}</p>}
            {(card.stopNumber || card.address) && (
              <p className="mt-1 text-sm break-words text-text-subtitle">
                {[card.stopNumber && `${factMessages.stopNumberLabel} ${card.stopNumber}`, card.address].filter(Boolean).join(" · ")}
              </p>
            )}
            {card.rows.length > 0 && (
              <ul className="mt-3 flex w-full flex-col gap-1.5">
                {card.rows.slice(0, MAXIMUM_ARRIVAL_ROW_COUNT).map((row, rowIndex) => (
                  <li key={rowIndex} className="flex min-h-10 items-center justify-between gap-3 rounded-notice bg-surface px-3 text-sm leading-none tracking-compact">
                    {card.kind === "bus" && row.label ? (
                      <span className="flex shrink-0 items-center gap-3">
                        <span className={`flex h-6 min-w-14 shrink-0 items-center justify-center rounded-sm px-2 font-medium ${BUS_ROUTE_TONE[row.routeType ?? ""] ?? "bg-surface-muted text-text"}`}>
                          {row.label}
                        </span>
                        {row.routeType && <span className="font-medium whitespace-nowrap text-text-subtitle">{row.routeType}</span>}
                      </span>
                    ) : (
                      <span className="min-w-0 font-medium break-keep text-text-subtitle">{row.label}</span>
                    )}
                    <span className="flex min-w-0 flex-col items-end gap-1 py-1.5 text-right">
                      <span className="max-w-full truncate font-semibold text-text">{row.valueText}</span>
                      {row.directionText && <span className="max-w-full truncate text-xs text-text-subtitle">{factMessages.formatToward(row.directionText)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {/* 출처 줄 (재단 공식 정보에서 온 카드는 공식 출처) */}
            <p className="mt-auto pt-3 text-xs leading-none tracking-compact text-text-subtitle">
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
        <Collapsible
          summary={resultMessages.formatMoreTransit(otherCards.length)}
          openSummary={listFoldMessages[messages.uiLanguage].collapseLabel}
        >
          <div className="pt-4">{toCardList(otherCards)}</div>
        </Collapsible>
      )}
    </div>
  );
}
