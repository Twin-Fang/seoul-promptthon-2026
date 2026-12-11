import type { NearbyInfo } from "@/api/seoulitApiTypes";
import type { PlaceFactMessages } from "@/i18n/PlaceFactMessages";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import type { IconName } from "@/design/components/Icon";

// 편의와 안전 구역에 두는 시설 종류 (데이터 서버가 주는 것만, 나머지는 가는 방법 구역)
export const SAFETY_FACILITY_TYPES = ["toilet", "touristInformation"] as const;
export type SafetyFacilityType = (typeof SAFETY_FACILITY_TYPES)[number];

const ICON_NAME_BY_SAFETY_FACILITY_TYPE: Record<SafetyFacilityType, IconName> = {
  toilet: "toilet",
  touristInformation: "info",
};

/** 시설 종류 > 전용 아이콘 (모르는 종류는 일반 핀) */
export function toSafetyFacilityIconName(facilityType: string): IconName {
  return ICON_NAME_BY_SAFETY_FACILITY_TYPE[facilityType as SafetyFacilityType] ?? "mapPin";
}

export interface SafetyCard {
  facilityType: SafetyFacilityType;
  // 종류 라벨 (관광안내소, 공중화장실)
  kindLabel: string;
  // 시설 이름
  title: string;
  // 걸어서 걸리는 시간 · 거리
  detailText: string;
  distanceMeters: number;
  // 주소, 전화, 운영시간, 시설 속성 (있는 값만)
  infoLines: string[];
  sourceText: string;
}

// 종류마다 바로 보이는 최대 장수 (나머지는 더 보기)
export const MAXIMUM_VISIBLE_CARDS_PER_KIND = 3;

function toInfoLines(facility: NearbyInfo["facilities"][number], labels: PlaceFactMessages): string[] {
  const attributes = facility.attributes;
  const attributeText = [
    attributes?.accessible && labels.accessibleLabel,
    attributes?.indoor === true && labels.indoorLabel,
    attributes?.indoor === false && labels.outdoorLabel,
    attributes?.isFree === true && labels.freeLabel,
    attributes?.isFree === false && labels.paidLabel,
    attributes?.placement && `${labels.placementLabel} ${attributes.placement}`,
    attributes?.level && `${labels.levelLabel} ${attributes.level}`,
  ]
    .filter(Boolean)
    .join(" · ");
  return [facility.address, facility.phone, facility.openingHours, attributeText].filter(
    (line): line is string => Boolean(line),
  );
}

/** 주변 시설 응답 > 편의와 안전 카드 (데이터 서버가 준 시설만, 종류 순서 > 가까운 순, 없으면 빈 목록 > 구역 숨김) */
export function toSafetyCards(
  facilities: NearbyInfo["facilities"],
  messages: TravelerMessages,
  sourceTextByType: Record<SafetyFacilityType, string>,
  // 거리 표기와 시설 속성 라벨 (테스트가 직접 읽는 파일이라 호출부에서 받음)
  details: { formatDistance: (meters: number) => string; labels: PlaceFactMessages },
): SafetyCard[] {
  return SAFETY_FACILITY_TYPES.flatMap((facilityType) =>
    facilities
      .filter((facility) => facility.type === facilityType)
      .sort((first, second) => first.distanceMeters - second.distanceMeters)
      .map((facility) => ({
        facilityType,
        kindLabel: messages.nearbyFacilityTypeText[facilityType],
        title: facility.name,
        detailText: [messages.formatWalkMinutes(facility.walkMinutes), details.formatDistance(facility.distanceMeters)].join(" · "),
        distanceMeters: facility.distanceMeters,
        infoLines: toInfoLines(facility, details.labels),
        sourceText: sourceTextByType[facilityType],
      })),
  );
}

/** 카드 목록 > 바로 보일 카드(종류마다 가까운 3곳)와 접어 둘 나머지 */
export function splitVisibleSafetyCards(cards: SafetyCard[]) {
  const visibleCards: SafetyCard[] = [];
  const hiddenCards: SafetyCard[] = [];
  const countByType = new Map<SafetyFacilityType, number>();
  for (const card of cards) {
    const count = countByType.get(card.facilityType) ?? 0;
    countByType.set(card.facilityType, count + 1);
    (count < MAXIMUM_VISIBLE_CARDS_PER_KIND ? visibleCards : hiddenCards).push(card);
  }
  return { visibleCards, hiddenCards };
}
