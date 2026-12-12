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

// 머리 알약 아이콘 크기 (수단별 가로폭, 높이 통일)
const ICON_SIZE_CLASS_BY_TRANSIT_KIND: Record<TransitKind, string> = {
  subway: "h-4 w-4",
  bus: "h-4 w-5",
  bike: "h-4 w-6",
  parking: "h-4 w-4",
};

// 대수 단위가 한 글자라 큰 숫자 옆에 붙여도 되는 언어 (그 밖은 "7 / 10" 숫자만: 단위가 길어 이름을 덮음)
const LANGUAGES_WITH_SHORT_COUNT_UNIT: readonly string[] = ["ko", "ja", "zh-CN", "zh-TW"];

/** "가는 방법" 카드에는 이름·거리와 수용량을 각 수단에 맞는 단위로 보여 준다. */
export function DirectionsDetails({ cards, messages }: { cards: TransitCard[]; messages: TravelerMessages }) {
  const resultMessages = getResultMessages(messages.uiLanguage);
  const factMessages = getPlaceFactMessages(messages.uiLanguage);
  const hasShortCountUnit = LANGUAGES_WITH_SHORT_COUNT_UNIT.includes(messages.uiLanguage);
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
        const spokenCount = [count, capacity].filter((value) => value !== undefined).map(formatCount).join(" / ");
        // 총량만 있으면 무슨 숫자인지 알 수 없어 단위를 붙임
        const toVisibleCount = (value: number) => (hasShortCountUnit || count === undefined ? formatCount(value) : String(value));
        return (
          <li key={`${card.kind}-${card.name}-${cardIndex}`} className="flex flex-col items-start rounded-field bg-surface-muted p-4">
            {/* 머리 알약: 흰 알약 + 아이콘 + 수단 이름 */}
            <p className="flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm leading-none font-semibold tracking-compact text-text">
              <Icon name={ICON_NAME_BY_TRANSIT_KIND[card.kind]} className={`${ICON_SIZE_CLASS_BY_TRANSIT_KIND[card.kind]} text-tag-teal`} />
              {toKindText(card.kind)}
            </p>
            {/* 이름 줄: 왼쪽 이름, 오른쪽 대수 (폭이 모자라면 대수가 다음 줄로) */}
            <div className="mt-3 flex w-full flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <p className="flex min-w-0 flex-1 basis-28 flex-wrap items-center gap-2 font-display text-lg font-bold tracking-heading break-words text-text">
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
                <p className="ml-auto flex max-w-full flex-wrap items-baseline justify-end gap-x-1.5 text-right tracking-heading">
                  <span className="sr-only">{spokenCount}</span>
                  {/* 시안: 큰 민트 숫자 + 작고 옅은 총량 */}
                  {count !== undefined && <strong aria-hidden className="text-metric font-bold whitespace-nowrap text-tag-teal tabular-nums">{toVisibleCount(count)}</strong>}
                  {capacity !== undefined && <span aria-hidden className="text-subhead font-light whitespace-nowrap text-text-subtitle">{count !== undefined && "/ "}{toVisibleCount(capacity)}</span>}
                </p>
              )}
            </div>
            {details.length > 0 && <p className="mt-1.5 text-sm font-medium tracking-compact text-text">{details.join(", ")}</p>}
            {(card.stopNumber || card.address) && (
              <p className="mt-1 text-sm break-words text-text-subtitle">
                {[card.stopNumber && `${factMessages.stopNumberLabel} ${card.stopNumber}`, card.address].filter(Boolean).join(" · ")}
              </p>
            )}
            {/* 출처 줄 (재단 지하철 안내에서 온 카드만 재단, 나머지는 서울시 자료) */}
            <p className="mt-auto pt-3 text-xs leading-none tracking-compact text-text-subtitle">
              {card.isFoundationSource ? resultMessages.foundationTransitSourceText : resultMessages.transitSourceText[card.kind]}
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
