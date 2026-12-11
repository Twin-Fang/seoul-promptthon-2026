import type { ReactNode } from "react";
import type { AnalyzedPlace, NearbyInfo, NearbyPlace } from "@/api/seoulitApiTypes";
import { InlineStatus } from "@/design/components/InlineStatus";
import { getResultMessages } from "@/i18n/ResultMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { DirectionsDetails } from "./DirectionsDetails";
import { PlaceMapLinkPills } from "./PlaceMapLinkPills";
import { NowSection } from "./NowSection";
import { toResultAnchorId, type ResultSectionId } from "./resultSectionIds";
import { toNowModel } from "./toNowModel";
import type { PlaceInfo } from "./usePlaceInfo";

interface InfoLine {
  key: string;
  name: string;
  walkMinutes: number | null;
}

const toPlaceLine = (place: NearbyPlace): InfoLine => ({
  key: `${place.title}-${place.address}`,
  name: place.title,
  walkMinutes: place.walkMinutes,
});

// 편의 구역에 두는 시설 (나머지는 이동 수단)
const COMFORT_FACILITY_TYPES = ["toilet", "touristInformation"];

/** 주변 시설을 이동 수단(지하철·버스·자전거) | 편의(화장실·관광안내소)로 나눔 */
function toFacilityLines(
  nearbyInfo: NearbyInfo | null,
  isTransit: boolean,
  messages: TravelerMessages,
): InfoLine[] {
  return (nearbyInfo?.facilities ?? [])
    .filter((facility) => !COMFORT_FACILITY_TYPES.includes(facility.type) === isTransit)
    .map((facility) => ({
      key: `${facility.type}-${facility.name}`,
      name: `${messages.nearbyFacilityTypeText[facility.type]} · ${facility.name}`,
      walkMinutes: facility.walkMinutes,
    }));
}

/** 선택한 장소로 만들 수 있는 구역 (데이터 있는 것만) */
export function findAvailableSectionIds(
  place: AnalyzedPlace | undefined,
  { nearbyInfo, cityNow, transit }: PlaceInfo,
  hasRouteSection: boolean,
): Set<ResultSectionId> {
  const nowModel = toNowModel(cityNow, place?.realtime ?? null, nearbyInfo);
  const facilities = nearbyInfo?.facilities ?? [];
  const availability: Array<[ResultSectionId, boolean]> = [
    ["now", nowModel !== null],
    ["visit", hasRouteSection],
    ["food", Boolean(nearbyInfo?.restaurants.length)],
    ["events", Boolean(nearbyInfo?.events.length || cityNow?.events?.length)],
    [
      "directions",
      Boolean(place?.official?.subwayInfo || place?.mapLinks) ||
        transit?.status === "ok" ||
        facilities.some((facility) => !COMFORT_FACILITY_TYPES.includes(facility.type)),
    ],
    ["safety", facilities.some((facility) => COMFORT_FACILITY_TYPES.includes(facility.type))],
  ];
  return new Set(availability.filter(([, isShown]) => isShown).map(([sectionId]) => sectionId));
}

function SectionPanel({
  sectionId,
  title,
  children,
}: {
  sectionId: ResultSectionId;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={toResultAnchorId(sectionId)}
      className="flex scroll-mt-32 animate-fade flex-col gap-4 rounded-field bg-surface-muted p-6"
    >
      <h3 className="text-lg font-semibold text-text">{title}</h3>
      {children}
    </section>
  );
}

function InfoLines({ lines, messages }: { lines: InfoLine[]; messages: TravelerMessages }) {
  return (
    <ul className="flex flex-col gap-2">
      {lines.map((line) => (
        <li key={line.key} className="flex justify-between gap-3 text-base">
          <span className="min-w-0 break-words text-text">{line.name}</span>
          {line.walkMinutes !== null && (
            <span className="shrink-0 text-text-muted tabular-nums">
              {messages.formatWalkMinutes(line.walkMinutes)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

interface ResultSectionsProps {
  place: AnalyzedPlace;
  placeInfo: PlaceInfo;
  messages: TravelerMessages;
}

/** 상세 아래 구역: 지금 가도 괜찮을까요, 맛집·카페, 행사·문화, 가는 방법, 편의와 안전 (선택한 장소 기준) */
export function ResultSections({ place, placeInfo, messages }: ResultSectionsProps) {
  const { nearbyInfo, cityNow, transit, isLoading, hasFailed } = placeInfo;
  const { sectionNames } = getResultMessages(messages.uiLanguage);
  const availableIds = findAvailableSectionIds(place, placeInfo, false);
  const nowModel = toNowModel(cityNow, place.realtime, nearbyInfo);
  const restaurantLines = nearbyInfo?.restaurants.map(toPlaceLine) ?? [];
  const eventLines = [
    ...(nearbyInfo?.events.map(toPlaceLine) ?? []),
    ...(cityNow?.events ?? []).map((event) => ({
      key: `city-${event.name}`,
      name: [event.name, event.period].filter(Boolean).join(" · "),
      walkMinutes: null,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      {isLoading && (
        <InlineStatus tone="info" isMuted>
          {messages.nearbyLoadingText}
        </InlineStatus>
      )}
      {hasFailed && <InlineStatus tone="warning">{messages.nearbyErrorText}</InlineStatus>}
      {nowModel ? (
        <NowSection model={nowModel} messages={messages} />
      ) : (
        place.realtimeUnavailableReason !== null && (
          <p className="text-sm text-text-muted">
            <span className="font-semibold">{messages.noLiveDataTitle}</span>
            {` · ${messages.realtimeUnavailableReasonText[place.realtimeUnavailableReason]}`}
          </p>
        )
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {availableIds.has("food") && (
          <SectionPanel sectionId="food" title={sectionNames.food}>
            <InfoLines lines={restaurantLines} messages={messages} />
          </SectionPanel>
        )}
        {availableIds.has("events") && (
          <SectionPanel sectionId="events" title={sectionNames.events}>
            <InfoLines lines={eventLines} messages={messages} />
          </SectionPanel>
        )}
        {availableIds.has("directions") && (
          <SectionPanel sectionId="directions" title={sectionNames.directions}>
            {place.official?.subwayInfo && (
              <p className="text-base whitespace-pre-line text-text">{place.official.subwayInfo}</p>
            )}
            <InfoLines lines={toFacilityLines(nearbyInfo, true, messages)} messages={messages} />
            {transit?.status === "ok" && <DirectionsDetails transit={transit} messages={messages} />}
            {place.mapLinks && <PlaceMapLinkPills mapLinks={place.mapLinks} messages={messages} />}
          </SectionPanel>
        )}
        {availableIds.has("safety") && (
          <SectionPanel sectionId="safety" title={sectionNames.safety}>
            <InfoLines lines={toFacilityLines(nearbyInfo, false, messages)} messages={messages} />
          </SectionPanel>
        )}
      </div>
    </div>
  );
}
